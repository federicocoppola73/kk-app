/**
 * Formato dei giocatori generati da Wikidata (repository kk-data, cartella generated/wikidata-players).
 * Qui c'e' solo logica pura (nessun modulo nativo): trasforma il formato compatto, filtra per difficolta' ed era.
 */

export type FootballDifficulty = 'iconic' | 'known' | 'hard' | 'expert';

/** Giocatore come e' scritto nei file: vedi il README di kk-data. */
export type CompactPlayer = {
  i: string; n: string; b: number | null; c: string | null; r: string | null; d: string; l: number;
  k: [string, number | null, number | null, number][];
};
export type ClubTable = Record<string, [string, string | null]>;

export type FootballStint = { clubId: string; club: string; country: string | null; from: number; to: number | null; loan: boolean };
export type FootballPlayer = {
  id: string; name: string; birthYear: number | null; nationality: string | null; role: string | null;
  difficulty: FootballDifficulty; links: number; stints: FootballStint[]; activeFrom: number; activeTo: number;
};

/** Stesso formato usato dal quiz Career Path. */
export type PathClub = { name: string; flag: string; from: number; to: number | null; loan?: boolean };
export type PathEntry = { id: string; name: string; clubs: PathClub[]; /** Pagine Wikipedia e ultimo anno di attivita': servono a dosare la difficolta' dei giri. */ links?: number; endYear?: number | null };

const DIFFICULTY: Record<string, FootballDifficulty> = { i: 'iconic', k: 'known', h: 'hard', e: 'expert' };
const HOME_NATION_FLAG: Record<string, string> = {
  'GB-ENG': '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}',
  'GB-SCT': '\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}',
  'GB-WLS': '\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}',
  'GB-NIR': '\u{1F1EC}\u{1F1E7}',
};

/** Bandiera emoji da un codice Paese. SU e YU (Stati che non esistono piu') e i codici sconosciuti danno una bandierina neutra. */
export function flagEmoji(code: string | null | undefined): string {
  if (!code) return '\u{1F3F3}\u{FE0F}';
  if (HOME_NATION_FLAG[code]) return HOME_NATION_FLAG[code];
  if (!/^[A-Z]{2}$/.test(code) || code === 'SU' || code === 'YU') return '\u{1F3F3}\u{FE0F}';
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

/** Dal formato compatto a giocatori con i club gia' risolti. I periodi senza anno di inizio o senza club noto si scartano. */
export function expandPlayers(compact: CompactPlayer[], clubs: ClubTable, currentYear: number): FootballPlayer[] {
  const out: FootballPlayer[] = [];
  for (const p of compact) {
    const stints: FootballStint[] = [];
    for (const [clubId, from, to, loan] of p.k) {
      const club = clubs[clubId];
      if (!club || from == null) continue;
      stints.push({ clubId, club: club[0], country: club[1], from, to: to ?? null, loan: loan === 1 });
    }
    if (stints.length === 0) continue;
    const activeFrom = Math.min(...stints.map((s) => s.from));
    const activeTo = Math.max(...stints.map((s) => s.to ?? currentYear));
    out.push({
      id: p.i, name: p.n, birthYear: p.b, nationality: p.c, role: p.r,
      difficulty: DIFFICULTY[p.d] ?? 'hard', links: p.l, stints, activeFrom, activeTo: Math.max(activeTo, activeFrom),
    });
  }
  return out;
}

export type PlayerFilter = {
  difficulties?: FootballDifficulty[];
  /** Anno iniziale del decennio, es. 1960: il giocatore deve aver giocato in quel decennio. */
  decade?: number;
  nationality?: string;
  minLinks?: number;
  minClubs?: number;
};

export function playedInDecade(p: FootballPlayer, decade: number): boolean {
  return p.activeFrom <= decade + 9 && p.activeTo >= decade;
}

export function selectPlayers(players: FootballPlayer[], f: PlayerFilter): FootballPlayer[] {
  return players.filter((p) =>
    (!f.difficulties || f.difficulties.includes(p.difficulty))
    && (f.decade === undefined || playedInDecade(p, f.decade))
    && (f.nationality === undefined || p.nationality === f.nationality)
    && (f.minLinks === undefined || p.links >= f.minLinks)
    && (f.minClubs === undefined || p.stints.length >= f.minClubs));
}

/** Per il quiz Career Path: stessa forma dei giocatori scritti a mano. */
export function toPathEntry(p: FootballPlayer, idPrefix = 'wd-'): PathEntry {
  return {
    id: `${idPrefix}${p.id}`,
    name: p.name,
    clubs: p.stints.map((s) => ({ name: s.club, flag: flagEmoji(s.country), from: s.from, to: s.to, ...(s.loan ? { loan: true } : {}) })),
    links: p.links,
    endYear: p.stints.some((s) => s.to === null) ? null : Math.max(...p.stints.map((s) => s.to as number)),
  };
}
