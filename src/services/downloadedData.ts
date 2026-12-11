/**
 * Dati scaricati on demand dal repository kk-data e conservati sul telefono (come le audioguide delle citta').
 * Questo file contiene la parte comune a giocatori, allenatori, club e stadi:
 *
 *  - sync(): controlla la versione pubblicata e, se serve, scarica i file nuovi. Non lancia mai errori:
 *    senza rete o con un file corrotto si tengono i dati gia' presenti.
 *  - load(): costruisce in memoria i dati dai file locali (una volta sola).
 *  - get(): accesso immediato ai dati gia' caricati (null se non ancora disponibili).
 *
 * I file nuovi si scaricano tutti prima in modo temporaneo e si controlla l'impronta sha256 di ognuno:
 * solo se sono tutti corretti sostituiscono quelli vecchi, cosi' i file di uno stesso gruppo restano coerenti.
 *
 * Una copia dei dati e' inclusa nell'app (`bundledData.ts`, generata da tools/dati/incorpora_dati.py): alla prima installazione si usa quella,
 * poi vale la piu' recente tra quella inclusa e quella scaricata (campo `creato` del manifest).
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';
import { BUNDLED } from '../data/bundledData';

/** Da cambiare in .../kk-data/main/... quando il ramo dati-wikidata sara' unito a main. */
export const FOOTBALL_DATA_ROOT_URL = 'https://raw.githubusercontent.com/federicocoppola73/kk-data/dati-wikidata/generated/';

const MANIFEST_TIMEOUT_MS = 15000;

export type ManifestFile = { nome: string; byte: number; sha256: string };
export type DataManifest = { versione: string; creato: string; fonte: string; file: ManifestFile[] };
export type SyncResult = 'aggiornato' | 'gia-aggiornato' | 'offline' | 'errore';
/** Legge un file JSON della cartella locale dei dati (null se manca o e' illeggibile). */
export type ReadJson = <J>(name: string) => Promise<J | null>;

export type DownloadedStoreConfig<T> = {
  folder: string;
  /** Costruisce i dati dai file locali; null se manca qualcosa di indispensabile. */
  build: (read: ReadJson, manifest: DataManifest) => Promise<T | null>;
};

export function createDownloadedStore<T>(config: DownloadedStoreConfig<T>) {
  const baseUrl = `${FOOTBALL_DATA_ROOT_URL}${config.folder}/`;
  const dir = `${FileSystem.documentDirectory ?? ''}kk-data/${config.folder}/`;
  let cache: T | null = null;
  let syncing: Promise<SyncResult> | null = null;
  let loading: Promise<T | null> | null = null;

  async function fetchManifest(): Promise<DataManifest | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MANIFEST_TIMEOUT_MS);
    try {
      // Il parametro evita che una copia vecchia in cache nasconda una versione nuova.
      const response = await fetch(`${baseUrl}manifest.json?t=${Date.now()}`, { signal: controller.signal });
      if (!response.ok) return null;
      const manifest = (await response.json()) as DataManifest;
      return manifest && typeof manifest.versione === 'string' && Array.isArray(manifest.file) ? manifest : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  const read: ReadJson = async <J,>(name: string) => {
    try {
      return JSON.parse(await FileSystem.readAsStringAsync(dir + name)) as J;
    } catch {
      return null;
    }
  };

  const bundled = BUNDLED[config.folder];
  const readBundled: ReadJson = async <J,>(name: string) => {
    try {
      const file = bundled?.files[name];
      return file ? (file() as J) : null;
    } catch {
      return null;
    }
  };

  /** I dati da usare: quelli scaricati, a meno che la copia inclusa nell'app non sia piu' recente (o non ci sia altro). */
  async function chooseSource(): Promise<{ manifest: DataManifest; from: 'local' | 'bundled' } | null> {
    const local = await read<DataManifest>('manifest.json');
    if (local && (!bundled || (local.creato ?? '') >= (bundled.manifest.creato ?? ''))) return { manifest: local, from: 'local' };
    return bundled ? { manifest: bundled.manifest, from: 'bundled' } : null;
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
    const source = await chooseSource();
    const local = source?.manifest ?? null;
    // Online c'e' una versione piu' vecchia di quella che gia' si ha: niente da scaricare.
    if (local && (manifest.creato ?? '') < (local.creato ?? '')) return 'gia-aggiornato';

    // Partendo dalla copia inclusa nell'app non c'e' nulla di scaricato: se serve aggiornare, si scarica tutto il gruppo.
    const missing: ManifestFile[] = [];
    for (const file of manifest.file) {
      const same = local?.file.find((f) => f.nome === file.nome)?.sha256 === file.sha256;
      if (!same || (source?.from === 'local' && !(await exists(dir + file.nome)))) missing.push(file);
    }
    if (source?.from === 'bundled' && missing.length > 0) missing.splice(0, missing.length, ...manifest.file);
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

  async function doLoad(): Promise<T | null> {
    const source = await chooseSource();
    if (!source) return null;
    const built = await config.build(source.from === 'bundled' ? readBundled : read, source.manifest);
    if (built) cache = built;
    return built;
  }

  const sync = (): Promise<SyncResult> => {
    if (!syncing) syncing = doSync().catch(() => 'errore' as SyncResult).finally(() => { syncing = null; });
    return syncing;
  };
  const load = (): Promise<T | null> => {
    if (cache) return Promise.resolve(cache);
    if (!loading) loading = doLoad().catch(() => null).finally(() => { loading = null; });
    return loading;
  };

  return {
    sync,
    load,
    get: (): T | null => cache,
    /** All'avvio: carica quello che c'e', poi aggiorna se serve e ricarica. */
    prepare(): void {
      void load()
        .then(() => sync())
        .then((result) => (result === 'aggiornato' || !cache ? load() : cache))
        .catch(() => undefined);
    },
  };
}
