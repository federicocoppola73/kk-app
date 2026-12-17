/**
 * Logica della modalita' Chrono: 4 carte (calciatori, club o stadi) da mettere in ordine di anno, dal piu' antico al piu' recente.
 * Qui c'e' solo la parte senza schermate: scelta delle carte per difficolta', controllo dei tentativi, punti e aiuti.
 *
 * Due modalita' di gioco:
 * - `player`: calciatori per anno di nascita;
 * - `venue`: club (anno di fondazione) e stadi (anno di inaugurazione) insieme; ogni round e' di un solo tipo, scelto in
 *   proporzione agli elementi ancora mai visti.
 *
 * La difficolta' e' la distanza in anni tra una carta e la successiva, in ordine di anno (mai 0: due carte con lo stesso anno
 * non si possono ordinare, quindi la soluzione e' sempre una sola).
 */
import { rand } from './rng';

export type ChronoLevel = 'veryEasy' | 'easy' | 'medium' | 'hard';
export const CHRONO_LEVELS: ChronoLevel[] = ['veryEasy', 'easy', 'medium', 'hard'];
/** Le due modalita' di gioco. */
export type ChronoMode = 'player' | 'venue';
/** Il tipo di elemento di un round. */
export type ChronoKind = 'player' | 'club' | 'stadium';

export const CHRONO_CARDS = 4;
/** Tentativi massimi in assoluto (livello difficile); gli altri livelli ne hanno 3, vedi `chronoMaxAttempts`. */
export const CHRONO_MAX_ATTEMPTS = 4;
/** Tentativi a disposizione in un round: 4 nel livello difficile, 3 negli altri. */
export const chronoMaxAttempts = (level: ChronoLevel): number => (level === 'hard' ? 4 : 3);
/** Punti di un round risolto al primo, secondo, terzo, quarto tentativo (il quarto esiste solo nel difficile). */
export const CHRONO_POINTS = [100, 70, 45, 25];

/** Anni tra una carta e la successiva (minimo e massimo). */
export const CHRONO_GAPS: Record<ChronoLevel, { min: number; max: number }> = {
  veryEasy: { min: 15, max: 60 },
  easy: { min: 10, max: 14 },
  medium: { min: 6, max: 9 },
  hard: { min: 3, max: 5 },
};
/** Fascia di notorieta' piu' bassa ammessa (0 = molto noti, 1 = noti, 2 = anche i meno noti). */
export const CHRONO_MAX_FAME_TIER: Record<ChronoLevel, 0 | 1 | 2> = { veryEasy: 0, easy: 1, medium: 2, hard: 2 };
const ATTEMPTS_PER_ROUND = 80;

/** Una carta: un codice, l'anno e la fascia di notorieta' (0 noti, 1 medi, 2 meno noti). */
export type ChronoEntry = { id: string; year: number; tier: 0 | 1 | 2 };
export type ChronoRound = {
  kind: ChronoKind;
  level: ChronoLevel;
  /** Le carte nell'ordine in cui si mostrano (mai gia' quello giusto). */
  cards: ChronoEntry[];
  /** I codici nell'ordine giusto, dal piu' antico. */
  solution: string[];
};

/** Tutti gli elementi di una modalita', divisi per tipo. */
export type ChronoSources = Partial<Record<ChronoKind, ChronoEntry[]>>;

/** Le carte possibili per un livello: abbastanza note per quel livello e senza codici ripetuti. */
export function chronoPool(entries: ChronoEntry[], level: ChronoLevel): ChronoEntry[] {
  const maxTier = CHRONO_MAX_FAME_TIER[level];
  const seen = new Set<string>();
  const out: ChronoEntry[] = [];
  for (const entry of entries) {
    if (entry.tier > maxTier || seen.has(entry.id) || !Number.isFinite(entry.year)) continue;
    seen.add(entry.id);
    out.push(entry);
  }
  return out;
}

const shuffle = <T,>(items: T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Primo indice con anno >= `year` in un elenco ordinato per anno. */
function lowerBound(sorted: ChronoEntry[], year: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid].year < year) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Un round: 4 carte con distanze tra un anno e il successivo nella fascia del livello. `exclude` sono codici da non usare
 * (gia' usciti). Restituisce null solo se con quei dati non si riesce a comporne nessuno.
 */
export function createChronoRound(pool: ChronoEntry[], kind: ChronoKind, level: ChronoLevel, exclude?: ReadonlySet<string>): ChronoRound | null {
  const usable = pool.filter((entry) => !exclude?.has(entry.id)).sort((a, b) => a.year - b.year || (a.id < b.id ? -1 : 1));
  if (usable.length < CHRONO_CARDS) return null;
  const { min, max } = CHRONO_GAPS[level];

  for (let attempt = 0; attempt < ATTEMPTS_PER_ROUND; attempt += 1) {
    const chain = [usable[Math.floor(rand() * usable.length)]];
    while (chain.length < CHRONO_CARDS) {
      const last = chain[chain.length - 1];
      const from = lowerBound(usable, last.year + min);
      const to = lowerBound(usable, last.year + max + 1);
      if (to <= from) break;
      chain.push(usable[from + Math.floor(rand() * (to - from))]);
    }
    if (chain.length < CHRONO_CARDS) continue;
    const solution = chain.map((entry) => entry.id);
    let cards = shuffle(chain);
    while (cards.every((card, i) => card.id === solution[i])) cards = shuffle(chain);
    return { kind, level, cards, solution };
  }
  return null;
}

/** Quante domande ha una partita e quante di ogni livello: mai tutte facili o tutte difficili. */
export const CHRONO_GAME_LENGTH = 10;
export const CHRONO_MIX: Record<ChronoLevel, number> = { veryEasy: 2, easy: 3, medium: 3, hard: 2 };

/** Tipo di round in proporzione agli elementi ancora disponibili (cosi' i tipi piu' ricchi escono piu' spesso). */
function pickKind(available: { kind: ChronoKind; count: number }[]): ChronoKind | null {
  const total = available.reduce((sum, item) => sum + item.count, 0);
  if (total <= 0) return null;
  let roll = rand() * total;
  for (const item of available) {
    roll -= item.count;
    if (roll < 0) return item.kind;
  }
  return available[available.length - 1].kind;
}

/**
 * Una partita di 10 round: livelli mescolati secondo CHRONO_MIX, in ordine casuale, senza mai ripetere una carta nella stessa
 * partita. `exclude` sono codici da evitare (per esempio quelli visti di recente).
 * Se un livello non riesce a comporre un round se ne prova un altro, cosi' la partita ha sempre 10 round se i dati bastano.
 */
export function createChronoGame(sources: ChronoSources, exclude?: ReadonlySet<string>): ChronoRound[] {
  const kinds = (Object.keys(sources) as ChronoKind[]).filter((kind) => (sources[kind]?.length ?? 0) > 0);
  const levels = shuffle(CHRONO_LEVELS.flatMap((level) => Array<ChronoLevel>(CHRONO_MIX[level]).fill(level)));
  const pools = new Map<string, ChronoEntry[]>();
  for (const kind of kinds) for (const level of CHRONO_LEVELS) pools.set(`${kind}:${level}`, chronoPool(sources[kind] ?? [], level));
  const used = new Set<string>(exclude ?? []);
  const rounds: ChronoRound[] = [];

  for (const wanted of levels) {
    // Prima il livello voluto, poi gli altri dal piu' vicino.
    const order = [wanted, ...CHRONO_LEVELS.filter((l) => l !== wanted).sort((a, b) => Math.abs(CHRONO_LEVELS.indexOf(a) - CHRONO_LEVELS.indexOf(wanted)) - Math.abs(CHRONO_LEVELS.indexOf(b) - CHRONO_LEVELS.indexOf(wanted)))];
    let built: ChronoRound | null = null;
    for (const level of order) {
      // Il tipo si sceglie tra quelli che hanno ancora elementi; se non riesce a comporre un round si prova l'altro.
      const open = kinds.map((kind) => ({ kind, count: (pools.get(`${kind}:${level}`) ?? []).filter((entry) => !used.has(entry.id)).length }));
      while (!built) {
        const kind = pickKind(open);
        if (!kind) break;
        built = createChronoRound(pools.get(`${kind}:${level}`) ?? [], kind, level, used);
        if (!built) open.find((item) => item.kind === kind)!.count = 0;
      }
      if (built) break;
    }
    if (!built) continue;
    built.solution.forEach((id) => used.add(id));
    rounds.push(built);
  }
  return rounds;
}

export type ChronoCheck = {
  /** Per ogni posizione del tentativo: la carta e' quella giusta per quel posto. */
  correct: boolean[];
  /** Tutte e 4 al posto giusto. */
  solved: boolean;
};

/** Confronta un ordine (codici, dal piu' antico) con la soluzione: le carte al posto giusto restano bloccate. */
export function checkChronoGuess(solution: string[], guess: string[]): ChronoCheck {
  const correct = solution.map((id, i) => guess[i] === id);
  return { correct, solved: guess.length === solution.length && correct.every(Boolean) };
}

/** Punti di un round risolto al tentativo `attempt` (da 1 a 4); 0 se non risolto o oltre i tentativi. */
export function chronoPoints(attempt: number): number {
  return Number.isInteger(attempt) && attempt >= 1 && attempt <= CHRONO_MAX_ATTEMPTS ? CHRONO_POINTS[attempt - 1] : 0;
}

/** Un round conta come "corretto" se risolto entro i tentativi. */
export const chronoCountsAsCorrect = (solvedAtAttempt: number | null): boolean => solvedAtAttempt !== null && solvedAtAttempt >= 1 && solvedAtAttempt <= CHRONO_MAX_ATTEMPTS;

/** Aiuto 50/50: due carte (a caso) di cui mostrare l'anno. */
export function pickChronoReveal(round: ChronoRound, count = 2): string[] {
  return shuffle(round.cards).slice(0, count).map((card) => card.id);
}

/** Aiuto Risposta: una carta non ancora al posto giusto, con la sua posizione, da bloccare. Null se sono tutte a posto. */
export function pickChronoLock(round: ChronoRound, current: string[]): { position: number; id: string } | null {
  const wrong = round.solution.map((id, position) => ({ id, position })).filter(({ id, position }) => current[position] !== id);
  return wrong.length ? wrong[Math.floor(rand() * wrong.length)] : null;
}
