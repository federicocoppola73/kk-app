/**
 * Database dei giocatori e degli allenatori generato da Wikidata, scaricato on demand dal repository kk-data e conservato
 * sul telefono (come le audioguide delle citta'). Si riscarica solo quando cambia la `versione` del manifest.
 *
 *  - sync(): controlla la versione pubblicata e, se serve, scarica i file nuovi. Non lancia mai errori:
 *    senza rete o con un file corrotto si tengono i dati gia' presenti.
 *  - load(): legge i file locali in memoria (una volta sola).
 *  - get(): accesso immediato ai dati gia' caricati (null se non ancora disponibili).
 *
 * I file nuovi si scaricano tutti prima in modo temporaneo e si controlla l'impronta sha256 di ognuno:
 * solo se sono tutti corretti sostituiscono quelli vecchi, cosi' club.json e i file delle persone restano coerenti.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';
import { expandPlayers, toPathEntry, type ClubTable, type CompactPlayer, type FootballPlayer, type PathEntry } from '../utils/footballFormat';

/** Da cambiare in .../kk-data/main/... quando il ramo dati-wikidata sara' unito a main. */
export const FOOTBALL_DATA_ROOT_URL = 'https://raw.githubusercontent.com/federicocoppola73/kk-data/dati-wikidata/generated/';

const MANIFEST_TIMEOUT_MS = 15000;

type ManifestFile = { nome: string; byte: number; sha256: string };
export type FootballManifest = {
  versione: string; creato: string; fonte: string;
  giocatori: { base: number; esperti: number }; club: number; file: ManifestFile[];
};
export type FootballData = { version: string; source: string; players: FootballPlayer[]; byId: Map<string, FootballPlayer> };
export type SyncResult = 'aggiornato' | 'gia-aggiornato' | 'offline' | 'errore';

/** Un tipo di dati: i giocatori e gli allenatori hanno cartelle e file separati ma lo stesso formato. */
type DatasetConfig = { folder: string; files: string; idPrefix: string };

function createDataset(config: DatasetConfig) {
  const baseUrl = `${FOOTBALL_DATA_ROOT_URL}${config.folder}/`;
  const dir = `${FileSystem.documentDirectory ?? ''}kk-data/${config.folder}/`;
  let cache: FootballData | null = null;
  let syncing: Promise<SyncResult> | null = null;
  let loading: Promise<FootballData | null> | null = null;

  async function fetchManifest(): Promise<FootballManifest | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MANIFEST_TIMEOUT_MS);
    try {
      // Il parametro evita che una copia vecchia in cache nasconda una versione nuova.
      const response = await fetch(`${baseUrl}manifest.json?t=${Date.now()}`, { signal: controller.signal });
      if (!response.ok) return null;
      const manifest = (await response.json()) as FootballManifest;
      return manifest && typeof manifest.versione === 'string' && Array.isArray(manifest.file) ? manifest : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function readJson<T>(name: string): Promise<T | null> {
    try {
      return JSON.parse(await FileSystem.readAsStringAsync(dir + name)) as T;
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
    const local = await readJson<FootballManifest>('manifest.json');

    const missing: ManifestFile[] = [];
    for (const file of manifest.file) {
      const same = local?.file.find((f) => f.nome === file.nome)?.sha256 === file.sha256;
      if (!same || !(await exists(dir + file.nome))) missing.push(file);
    }
    if (missing.length === 0 && local?.versione === manifest.versione) return 'gia-aggiornato';

    const temp = `${dir}nuovo/`;
    try {
      await FileSystem.deleteAsync(temp, { idempotent: true });
      await FileSystem.makeDirectoryAsync(temp, { intermediates: true });
      for (const file of missing) {
        const result = await FileSystem.downloadAsync(baseUrl + file.nome, temp + file.nome);
        if (result.status !== 200) throw new Error(`download ${file.nome}: ${result.status}`);
        if ((await sha256Of(temp + file.nome)) !== file.sha256) throw new Error(`impronta errata: ${file.nome}`);
      }
      // Tutti i file sono corretti: ora si sostituiscono quelli vecchi.
      for (const file of missing) {
        await FileSystem.deleteAsync(dir + file.nome, { idempotent: true });
        await FileSystem.moveAsync({ from: temp + file.nome, to: dir + file.nome });
      }
      await FileSystem.writeAsStringAsync(`${dir}manifest.json`, JSON.stringify(manifest));
      cache = null; // la prossima lettura prende i dati nuovi
      return 'aggiornato';
    } catch (error) {
      console.warn(`Aggiornamento dati (${config.folder}) non riuscito:`, error);
      return 'errore';
    } finally {
      await FileSystem.deleteAsync(temp, { idempotent: true }).catch(() => undefined);
    }
  }

  async function doLoad(): Promise<FootballData | null> {
    const manifest = await readJson<FootballManifest>('manifest.json');
    const clubs = await readJson<ClubTable>('club.json');
    const base = await readJson<CompactPlayer[]>(`${config.files}-base.json`);
    if (!manifest || !clubs || !base) return null;
    const experts = (await readJson<CompactPlayer[]>(`${config.files}-esperti.json`)) ?? [];
    const players = expandPlayers([...base, ...experts], clubs, new Date().getFullYear());
    cache = { version: manifest.versione, source: manifest.fonte, players, byId: new Map(players.map((p) => [p.id, p])) };
    return cache;
  }

  const sync = (): Promise<SyncResult> => {
    if (!syncing) syncing = doSync().catch(() => 'errore' as SyncResult).finally(() => { syncing = null; });
    return syncing;
  };
  const load = (): Promise<FootballData | null> => {
    if (cache) return Promise.resolve(cache);
    if (!loading) loading = doLoad().catch(() => null).finally(() => { loading = null; });
    return loading;
  };

  return {
    idPrefix: config.idPrefix,
    sync,
    load,
    get: (): FootballData | null => cache,
    find(id: string): PathEntry | undefined {
      const player = id.startsWith(config.idPrefix) ? cache?.byId.get(id.slice(config.idPrefix.length)) : undefined;
      return player ? toPathEntry(player, config.idPrefix) : undefined;
    },
    /** All'avvio: carica quello che c'e', poi aggiorna se serve e ricarica. */
    prepare(): void {
      void load()
        .then(() => sync())
        .then((result) => (result === 'aggiornato' || !cache ? load() : cache))
        .catch(() => undefined);
    },
  };
}

const playersSet = createDataset({ folder: 'wikidata-players', files: 'giocatori', idPrefix: 'wd-' });
const coachesSet = createDataset({ folder: 'wikidata-coaches', files: 'allenatori', idPrefix: 'wc-' });

export const syncFootballData = () => playersSet.sync();
export const loadFootballData = () => playersSet.load();
export const getFootballData = () => playersSet.get();
export const syncCoachData = () => coachesSet.sync();
export const loadCoachData = () => coachesSet.load();
export const getCoachData = () => coachesSet.get();
export const PLAYER_ID_PREFIX = playersSet.idPrefix;
export const COACH_ID_PREFIX = coachesSet.idPrefix;

/** Un giocatore o un allenatore del database nel formato del quiz Career Path, dal suo codice (`wd-Q615`, `wc-Q123`). */
export function findPathEntry(id: string): PathEntry | undefined {
  return playersSet.find(id) ?? coachesSet.find(id);
}

/** Carica e aggiorna tutti i dati (giocatori e allenatori), per i duelli. */
export async function refreshAllFootballData(): Promise<void> {
  await Promise.all([playersSet.load(), coachesSet.load()]);
  const results = await Promise.all([playersSet.sync(), coachesSet.sync()]);
  if (results.includes('aggiornato')) await Promise.all([playersSet.load(), coachesSet.load()]);
}

/** All'avvio dell'app: aggiorna se serve e poi carica in memoria. Non blocca l'interfaccia. */
export function prepareFootballData(): void {
  playersSet.prepare();
  coachesSet.prepare();
}
