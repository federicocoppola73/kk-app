/**
 * Competizioni (kk-data/generated/wikidata-competitions): ogni edizione di un torneo per nazionali con le squadre partecipanti,
 * il piazzamento, gli allenatori e qualche curiosita'. La risposta del quiz e' una nazionale di una edizione.
 */
import type { SupportedLocale } from '../i18n/locales';

/** Un'edizione come scritta nel file. */
export type CompactEdition = {
  i: string;                       // codice Wikidata
  t: string;                       // torneo (wc, euro, copa, ...)
  y: string;                       // anno (anche "1930" o "2019-20")
  h?: string[];                    // paesi ospitanti
  a: string[];                     // tutte le partecipanti
  p: Record<string, string>;       // piazzamento per squadra (1, 2, 3, 4, sf, qf, r16, r32, g2, g)
  c?: Record<string, string>;      // allenatore per squadra
  s?: string[];                    // capocannonieri del torneo
  m?: string[];                    // miglior giocatore
  n?: number;
};
export type TeamNames = { c: string; k?: string; n: Partial<Record<'it' | 'es' | 'fr' | 'de', string>> };
export type CompetitionFile = {
  tornei: Record<string, Partial<Record<SupportedLocale, string>>>;
  squadre: Record<string, TeamNames>;
  edizioni: CompactEdition[];
};

/** Una domanda possibile: una squadra in una edizione. */
export type CompetitionItem = {
  id: string;                      // "<edizione>|<squadra>"
  edition: CompactEdition;
  team: string;
  outcome: string;
  tier: 0 | 1 | 2;
  points: number;
};

export const COMPETITION_ID_SEP = '|';
export const COMPETITION_BASE_POINTS = 100;
/** Quanta parte di un giro viene da ogni fascia (facili, medi, difficili). */
export const COMPETITION_MIX = [0.5, 0.3, 0.2];
export const COMPETITION_TIER_POINTS = [1, 1.2, 1.4];

/** Torneo piu' noto = domanda piu' facile. */
const TOURNAMENT_BASE_TIER: Record<string, 0 | 1 | 2> = { wc: 0, euro: 0, copa: 1, afcon: 1, asian: 1, gold: 1, conf: 1, ofc: 2, unl: 2, cunl: 2 };

/** I piazzamenti che diventano risposte. Le fasi meno prestigiose valgono solo per i Mondiali, dove la classifica e' completa. */
const TOP_OUTCOMES = new Set(['1', '2', '3', '4', 'sf']);
const WC_OUTCOMES = new Set(['qf', 'r16', 'r32', 'g2', 'g']);

export function outcomeTier(tournament: string, outcome: string): 0 | 1 | 2 {
  const base = TOURNAMENT_BASE_TIER[tournament] ?? 1;
  const extra = WC_OUTCOMES.has(outcome) ? 1 : 0;
  return Math.min(2, base + extra) as 0 | 1 | 2;
}

/** Squadre che nel tempo sono la stessa nazionale: non possono essere una l'errore dell'altra. */
const LINEAGES: string[][] = [
  ['Germany', 'West Germany'],
  ['Russia', 'Soviet Union', 'CIS'],
  ['Serbia', 'Yugoslavia', 'FR Yugoslavia', 'Serbia and Montenegro'],
  ['Czech Republic', 'Czechoslovakia'],
  ['DR Congo', 'Zaire'],
  ['Egypt', 'United Arab Republic'],
  ['Indonesia', 'Dutch East Indies'],
  ['Myanmar', 'Burma'],
  ['Cambodia', 'Khmer Republic'],
  ['Burkina Faso', 'Upper Volta'],
  ['Yemen', 'South Yemen'],
  ['Vietnam', 'South Vietnam'],
  ['Taiwan', 'Chinese Taipei', 'Republic of China'],
  ['Netherlands', 'Netherlands Antilles'],
  ['Vanuatu', 'New Hebrides'],
];
const LINEAGE_OF = new Map<string, string>();
LINEAGES.forEach((group) => group.forEach((name) => LINEAGE_OF.set(name, group[0])));
export const lineageKey = (team: string): string => LINEAGE_OF.get(team) ?? team;

export function expandCompetitions(file: CompetitionFile): CompetitionItem[] {
  const items: CompetitionItem[] = [];
  for (const edition of file.edizioni) {
    for (const [team, outcome] of Object.entries(edition.p)) {
      if (!TOP_OUTCOMES.has(outcome) && !(edition.t === 'wc' && WC_OUTCOMES.has(outcome))) continue;
      if (!file.squadre[team]) continue;
      const tier = outcomeTier(edition.t, outcome);
      items.push({ id: `${edition.i}${COMPETITION_ID_SEP}${team}`, edition, team, outcome, tier, points: Math.round(COMPETITION_BASE_POINTS * COMPETITION_TIER_POINTS[tier]) });
    }
  }
  return items;
}

/** Il nome di una squadra nella lingua scelta (inglese se manca la traduzione). */
export function teamName(squadre: CompetitionFile['squadre'], team: string, locale: SupportedLocale): string {
  const names = squadre[team]?.n;
  return (locale !== 'en' && names?.[locale]) || team;
}

/** La bandierina come emoji dal codice ISO a due lettere (vuota per le squadre storiche). */
export function teamFlag(squadre: CompetitionFile['squadre'], team: string): string {
  const code = squadre[team]?.c;
  if (!code || code.length !== 2) return '';
  return String.fromCodePoint(...[...code.toUpperCase()].map((ch) => 0x1f1a5 + ch.charCodeAt(0)));
}

export function tournamentName(tornei: CompetitionFile['tornei'], code: string, locale: SupportedLocale): string {
  return tornei[code]?.[locale] ?? tornei[code]?.en ?? code;
}

/** Quante edizioni precedenti dello stesso torneo ha giocato questa squadra (le nazionali che cambiano nome contano come una). */
export function previousAppearances(edizioni: CompactEdition[], edition: CompactEdition, team: string): number {
  const key = lineageKey(team);
  const year = Number.parseInt(edition.y, 10) || 0;
  return edizioni.filter((other) => other.t === edition.t && other.i !== edition.i && (Number.parseInt(other.y, 10) || 0) < year && other.a.some((name) => lineageKey(name) === key)).length;
}

/** L'edizione mette a confronto almeno tre continenti (Mondiali, Confederations Cup): solo allora il continente e' un indizio utile. */
export function isMultiContinent(squadre: CompetitionFile['squadre'], edition: CompactEdition): boolean {
  return new Set(edition.a.map((name) => squadre[name]?.k).filter(Boolean)).size >= 3;
}
