/**
 * Database dei giocatori generato da Wikidata, scaricato on demand dal repository kk-data e conservato sul telefono
 * (come le audioguide delle citta'). Si riscarica solo quando cambia la `versione` del manifest.
 *
 *  - syncFootballData(): controlla la versione pubblicata e, se serve, scarica i file nuovi. Non lancia mai errori:
 *    senza rete o con un file corrotto si tengono i dati gia' presenti.
 *  - loadFootballData(): legge i file locali in memoria (una volta sola).
 *  - getFootballData(): accesso immediato ai dati gia' caricati (null se non ancora disponibili).
 *
 * I file nuovi si scaricano tutti prima in modo temporaneo e si controlla l'impronta sha256 di ognuno:
 * solo se sono tutti corretti sostituiscono quelli vecchi, cosi' club.json e giocatori restano sempre coerenti.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';
import { expandPlayers, toPathEntry, type ClubTable, type CompactPlayer, type FootballPlayer, type PathEntry } from '../utils/footballFormat';

/** Da cambiare in .../kk-data/main/... quando il ramo dati-wikidata sara' unito a main. */
export const FOOTBALL_DATA_BASE_URL = 'https://raw.githubusercontent.com/federicocoppola73/kk-data/dati-wikidata/generated/wikidata-players/';

const DIR = `${FileSystem.documentDirectory ?? ''}kk-data/wikidata-players/`;
const MANIFEST_TIMEOUT_MS = 15000;

type ManifestFile = { nome: string; byte: number; sha256: string };
export type FootballManifest = {
  versione: string; creato: string; fonte: string;
  giocatori: { base: number; esperti: number }; club: number; file: ManifestFile[];
};
export type FootballData = { version: string; source: string; players: FootballPlayer[]; byId: Map<string, FootballPlayer> };
export type SyncResult = 'aggiornato' | 'gia-aggiornato' | 'offline' | 'errore';

let cache: FootballData | null = null;
let syncing: Promise<SyncResult> | null = null;
let loading: Promise<FootballData | null> | null = null;

async function fetchManifest(): Promise<FootballManifest | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MANIFEST_TIMEOUT_MS);
  try {
    // Il parametro evita che una copia vecchia in cache nasconda una versione nuova.
    const response = await fetch(`${FOOTBALL_DATA_BASE_URL}manifest.json?t=${Date.now()}`, { signal: controller.signal });
    if (!response.ok) return null;
    const manifest = (await response.json()) as FootballManifest;
    return manifest && typeof manifest.versione === 'string' && Array.isArray(manifest.file) ? manifest : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readLocalManifest(): Promise<FootballManifest | null> {
  try {
    return JSON.parse(await FileSystem.readAsStringAsync(`${DIR}manifest.json`)) as FootballManifest;
  } catch {
    return null;
  }
}

async function exists(path: string): Promise<boolean> {
  try { return (await FileSystem.getInfoAsync(path)).exists; } catch { return false; }
}

async function sha256Of(path: string): Promise<string> {
  const text = await FileSystem.readAsStringAsync(path);
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text, { encoding: Crypto.CryptoEncoding.HEX });
}

async function doSync(): Promise<SyncResult> {
  const manifest = await fetchManifest();
  if (!manifest) return 'offline';
  const local = await readLocalManifest();

  const missing: ManifestFile[] = [];
  for (const file of manifest.file) {
    const same = local?.file.find((f) => f.nome === file.nome)?.sha256 === file.sha256;
    if (!same || !(await exists(DIR + file.nome))) missing.push(file);
  }
  if (missing.length === 0 && local?.versione === manifest.versione) return 'gia-aggiornato';

  const temp = `${DIR}nuovo/`;
  try {
    await FileSystem.deleteAsync(temp, { idempotent: true });
    await FileSystem.makeDirectoryAsync(temp, { intermediates: true });
    for (const file of missing) {
      const result = await FileSystem.downloadAsync(FOOTBALL_DATA_BASE_URL + file.nome, temp + file.nome);
      if (result.status !== 200) throw new Error(`download ${file.nome}: ${result.status}`);
      if ((await sha256Of(temp + file.nome)) !== file.sha256) throw new Error(`impronta errata: ${file.nome}`);
    }
    // Tutti i file sono corretti: ora si sostituiscono quelli vecchi.
    for (const file of missing) {
      await FileSystem.deleteAsync(DIR + file.nome, { idempotent: true });
      await FileSystem.moveAsync({ from: temp + file.nome, to: DIR + file.nome });
    }
    await FileSystem.writeAsStringAsync(`${DIR}manifest.json`, JSON.stringify(manifest));
    cache = null; // la prossima lettura prende i dati nuovi
    return 'aggiornato';
  } catch (error) {
    console.warn('Aggiornamento dati calcio non riuscito:', error);
    return 'errore';
  } finally {
    await FileSystem.deleteAsync(temp, { idempotent: true }).catch(() => undefined);
  }
}

export function syncFootballData(): Promise<SyncResult> {
  if (!syncing) syncing = doSync().catch(() => 'errore' as SyncResult).finally(() => { syncing = null; });
  return syncing;
}

async function readJson<T>(name: string): Promise<T | null> {
  try {
    return JSON.parse(await FileSystem.readAsStringAsync(DIR + name)) as T;
  } catch {
    return null;
  }
}

async function doLoad(): Promise<FootballData | null> {
  const manifest = await readLocalManifest();
  const clubs = await readJson<ClubTable>('club.json');
  const base = await readJson<CompactPlayer[]>('giocatori-base.json');
  if (!manifest || !clubs || !base) return null;
  const experts = (await readJson<CompactPlayer[]>('giocatori-esperti.json')) ?? [];
  const players = expandPlayers([...base, ...experts], clubs, new Date().getFullYear());
  cache = { version: manifest.versione, source: manifest.fonte, players, byId: new Map(players.map((p) => [p.id, p])) };
  return cache;
}

export function loadFootballData(): Promise<FootballData | null> {
  if (cache) return Promise.resolve(cache);
  if (!loading) loading = doLoad().catch(() => null).finally(() => { loading = null; });
  return loading;
}

/** Dati gia' in memoria, subito (nessuna attesa). Null se non ancora scaricati o caricati. */
export function getFootballData(): FootballData | null {
  return cache;
}

/** Un giocatore del database nel formato del quiz Career Path, dal suo codice (`wd-Q615`). Undefined se non c'e'. */
export function findPathEntry(id: string): PathEntry | undefined {
  const player = id.startsWith('wd-') ? cache?.byId.get(id.slice(3)) : undefined;
  return player ? toPathEntry(player) : undefined;
}

/** All'avvio dell'app: aggiorna se serve e poi carica in memoria. Non blocca l'interfaccia. */
export function prepareFootballData(): void {
  void loadFootballData()
    .then(() => syncFootballData())
    .then((result) => (result === 'aggiornato' || !cache ? loadFootballData() : cache))
    .catch(() => undefined);
}
