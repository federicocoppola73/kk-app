/**
 * Le domande gia' viste, per modalita', conservate sul telefono. Servono a non riproporre le stesse domande a chi gioca spesso
 * (vedi `pickFresh`). Se la memoria del telefono non risponde non succede nulla: si pesca a caso come prima.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { markSeenIds, pickFresh, pickMixed } from '../utils/freshPick';

export type SeenMode = 'player' | 'career' | 'coach' | 'club' | 'stadium' | 'competition' | 'chronoPlayer' | 'chronoVenue';
const MODES: SeenMode[] = ['player', 'career', 'coach', 'club', 'stadium', 'competition', 'chronoPlayer', 'chronoVenue'];
const KEY = 'kk-seen-v1-';

const cache: Partial<Record<SeenMode, string[]>> = {};
const loading: Partial<Record<SeenMode, Promise<void>>> = {};

function load(mode: SeenMode): Promise<void> {
  loading[mode] ??= AsyncStorage.getItem(KEY + mode)
    .then((raw) => {
      let stored: string[] = [];
      try { const parsed: unknown = raw ? JSON.parse(raw) : []; stored = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []; } catch { stored = []; }
      // Quello gia' segnato in memoria mentre si caricava e' piu' recente di quanto salvato.
      cache[mode] = markSeenIds(stored, cache[mode] ?? []);
    })
    .catch(() => { cache[mode] ??= []; });
  return loading[mode] as Promise<void>;
}

function persist(mode: SeenMode): void {
  void load(mode).then(() => AsyncStorage.setItem(KEY + mode, JSON.stringify(cache[mode] ?? []))).catch(() => undefined);
}

/** All'avvio dell'app: carica gli elenchi, cosi' sono pronti quando si apre un quiz. */
export function prepareSeenItems(): void {
  MODES.forEach((mode) => void load(mode));
}

/** Segna come viste queste domande (codici). */
export function markSeen(mode: SeenMode, ids: string[]): void {
  cache[mode] = markSeenIds(cache[mode] ?? [], ids);
  persist(mode);
}

/** Sceglie `count` elementi dando la precedenza ai mai visti (e, con `mix`, dosando facili/medi/difficili) e li segna come visti. */
export function pickUnseen<T extends { id: string }>(
  mode: SeenMode, pool: T[], count: number, shuffle: <U>(items: U[]) => U[], mix?: { tierOf: (item: T) => number; shares: number[] },
): T[] {
  void load(mode);
  const seen = cache[mode] ?? [];
  const picked = mix ? pickMixed(pool, seen, count, shuffle, mix.tierOf, mix.shares) : pickFresh(pool, seen, count, shuffle);
  markSeen(mode, picked.map((item) => item.id));
  return picked;
}

/** Gli elementi gia' visti in una modalita' (per le modalita' che compongono le domande da se', come Chrono). */
export function getSeen(mode: SeenMode): ReadonlySet<string> {
  void load(mode);
  return new Set(cache[mode] ?? []);
}

/** Dimentica quanto visto in una modalita': si usa quando i dati sono finiti e si riparte da capo. */
export function resetSeen(mode: SeenMode): void {
  cache[mode] = [];
  persist(mode);
}
