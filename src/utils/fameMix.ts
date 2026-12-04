/**
 * Giri misti per i quiz sui giocatori e sugli allenatori: facili (molto noti), medi e difficili (poco noti).
 * La notorietà è il numero di pagine Wikipedia; le fasce si calcolano sul gruppo di domande disponibile (i primi 30%, i 40% di mezzo,
 * l'ultimo 30%), perche' giocatori e allenatori hanno numeri di pagine molto diversi.
 * Chi ha chiuso la carriera da tanto tempo e' meno conosciuto da chi gioca oggi: scala di una fascia verso il difficile.
 */
export const PEOPLE_MIX = [0.5, 0.3, 0.2];
/** Moltiplicatore dei punti per fascia: facili x1, medi x1,2, difficili x1,4 (i meno noti e i piu' lontani nel tempo valgono di piu'). */
export const TIER_POINTS = [1, 1.2, 1.4];
/** Chi ha smesso prima di questo anno e' considerato "d'altri tempi". */
export const OLD_BEFORE_YEAR = 1995;

type Tier = 0 | 1 | 2;
type Tiering<T> = (item: T) => Tier;
const cache = new WeakMap<object, Tiering<never>>();

/** `endYearOf`: ultimo anno di attivita' (null = ancora in attivita'). Senza dati la fascia e' quella media. */
export function fameTierOf<T extends { id: string }>(
  pool: T[], linksOf: (item: T) => number | undefined, endYearOf: (item: T) => number | null | undefined,
): Tiering<T> {
  const cached = cache.get(pool);
  if (cached) return cached as Tiering<T>;
  const sorted = pool.map(linksOf).filter((n): n is number => typeof n === 'number').sort((a, b) => b - a);
  const high = sorted[Math.floor(sorted.length * 0.3)] ?? Infinity;
  const mid = sorted[Math.floor(sorted.length * 0.7)] ?? Infinity;
  const tierOf: Tiering<T> = (item) => {
    const links = linksOf(item);
    if (links === undefined) return 1;
    const base: Tier = links > high ? 0 : links > mid ? 1 : 2;
    const end = endYearOf(item);
    return typeof end === 'number' && end < OLD_BEFORE_YEAR ? (base === 0 ? 1 : 2) : base;
  };
  cache.set(pool, tierOf as Tiering<never>);
  return tierOf;
}

/** Etichetta di difficolta' per la fascia di una domanda (0 facile, 1 media, 2 difficile); senza fascia nessuna etichetta. */
export function difficultyBadge(tier: 0 | 1 | 2 | undefined, copy: { levelEasy: string; levelMedium: string; levelHard: string }): { tier: 0 | 1 | 2; label: string } | undefined {
  return tier === undefined ? undefined : { tier, label: [copy.levelEasy, copy.levelMedium, copy.levelHard][tier] };
}
