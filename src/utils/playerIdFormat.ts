/**
 * Giocatori per la sfida Player ID: dai giocatori scaricati (kk-data) e dai loro dati biografici (bio.json) si ricavano
 * i 5 indizi, senza nominare i club (quelli sono di Career Path): nazionalita', data e luogo di nascita,
 * periodo di attivita', ruolo e fisico, carriera in numeri con i premi principali.
 * Solo logica pura (nessun modulo nativo).
 */
import type { SupportedLocale } from '../i18n/locales';
import { COUNTRY_NAMES } from './countryNames';
import type { FootballPlayer } from './footballFormat';

/** Come e' scritto in bio.json: [luogo EN, luogo IT, Paese del luogo, altezza cm, piede, data AAAA-MM-GG, premi?]. */
export type CompactBio = [string, string, string, number, string, string, [string, number][]?];

export type PlayerBio = {
  birthPlace: string; birthPlaceIt: string; birthCountry: string; heightCm: number; foot: string; birthDate: string; awards: [string, number][];
};

export function expandBio(compact: CompactBio): PlayerBio {
  return {
    birthPlace: compact[0], birthPlaceIt: compact[1], birthCountry: compact[2], heightCm: compact[3] || 0,
    foot: compact[4], birthDate: compact[5], awards: compact[6] ?? [],
  };
}

export type PlayerClueKey = 'nationality' | 'birthplace' | 'era' | 'role' | 'fact';
export type FixedClue = { key: PlayerClueKey; en: string; it: string };

export type PlayerIdItem = {
  id: string; name: string; nationality: string; role: string | null;
  /** Meta' della carriera in anni: serve a scegliere risposte sbagliate della stessa epoca. */
  center: number;
  /** Solo gruppo fisso: indizi gia' scritti (en/it). */
  fixedClues?: FixedClue[];
  /** Pagine Wikipedia: misura quanto e' noto (serve a dosare la difficolta' dei giri). */
  links?: number;
  birthYear?: number; bio?: PlayerBio; activeFrom?: number; activeTo?: number | null; clubs?: number; countries?: number;
  /** Club attuale (se gioca ancora) o ultimo club: ultimo aiuto nell'ultimo indizio. */
  lastClub?: string; lastClubCurrent?: boolean;
};

/** Lingue minime della pagina Wikipedia per entrare nel quiz: tiene i giocatori che un appassionato puo' conoscere. */
export const PLAYER_ID_MIN_LINKS = 40;
export const PLAYER_ID_MIN_POOL = 100;
/** Un ultimo periodo senza fine conta come "ancora in attivita'" solo se e' iniziato da non piu' di tanti anni. */
const ACTIVE_MAX_AGE = 6;
/** Wikidata include il settore giovanile: la carriera "vera" si conta dai 16 anni. */
const SENIOR_AGE = 16;
/**
 * Paesi i cui giocatori hanno molte lingue Wikipedia anche se sono noti quasi solo in patria: chi non ha mai giocato all'estero
 * entra solo con almeno tante lingue (Giappone: 139 giocatori nel gruppo, ma 61 hanno giocato solo in Giappone).
 */
const DOMESTIC_ONLY_MIN_LINKS: Record<string, number> = { JP: 60 };

/** Null se mancano dati indispensabili o se non si sa se il giocatore e' ancora in attivita'. */
export function toPlayerIdItem(player: FootballPlayer, bio: PlayerBio | undefined, currentYear: number): PlayerIdItem | null {
  if (!bio || !bio.birthPlace || !player.nationality || !COUNTRY_NAMES[player.nationality] || !player.role) return null;
  if (player.birthYear == null || player.links < PLAYER_ID_MIN_LINKS) return null;
  const open = player.stints.filter((s) => s.to == null);
  const lastOpenFrom = open.length ? Math.max(...open.map((s) => s.from)) : null;
  if (lastOpenFrom !== null && lastOpenFrom < currentYear - ACTIVE_MAX_AGE) return null;
  const known = player.stints.filter((s) => s.to != null).map((s) => s.to as number);
  const activeTo = lastOpenFrom !== null ? null : Math.max(...known);
  const seniorFrom = player.birthYear + SENIOR_AGE;
  // I periodi finiti prima dei 16 anni sono settore giovanile: non contano ne' come club ne' come inizio carriera.
  const senior = player.stints.filter((s) => s.to == null || s.to > seniorFrom);
  const clubs = new Set(senior.map((s) => s.clubId)).size;
  if (clubs < 1) return null;
  const countries = new Set(senior.map((s) => s.country).filter(Boolean)).size;
  // Club attuale (periodo ancora aperto) oppure ultimo club in cui ha giocato; i prestiti contano solo se non c'e' altro.
  const lastStint = (() => {
    const pool = senior.filter((s) => !s.loan).length ? senior.filter((s) => !s.loan) : senior;
    return [...pool].sort((a, b) => ((a.to ?? 9999) - (b.to ?? 9999)) || (a.from - b.from)).pop();
  })();
  const domesticOnlyMin = DOMESTIC_ONLY_MIN_LINKS[player.nationality];
  if (domesticOnlyMin && player.links < domesticOnlyMin && !senior.some((s) => s.country && s.country !== player.nationality)) return null;
  const activeFrom = Math.max(Math.min(...senior.map((s) => s.from)), seniorFrom);
  if (activeTo !== null && activeTo < activeFrom) return null;
  return {
    id: `wd-${player.id}`, name: player.name, nationality: player.nationality, role: player.role,
    center: (activeFrom + (activeTo ?? currentYear)) / 2,
    links: player.links, birthYear: player.birthYear, bio, activeFrom, activeTo, clubs, countries,
    lastClub: lastStint?.club, lastClubCurrent: lastStint ? lastStint.to == null : false,
  };
}

const ROLE_NAMES: Record<string, Record<SupportedLocale, string>> = {
  goalkeeper: { en: 'Goalkeeper', it: 'Portiere', es: 'Portero', fr: 'Gardien', de: 'Torwart' },
  defender: { en: 'Defender', it: 'Difensore', es: 'Defensa', fr: 'Défenseur', de: 'Verteidiger' },
  midfielder: { en: 'Midfielder', it: 'Centrocampista', es: 'Centrocampista', fr: 'Milieu', de: 'Mittelfeldspieler' },
  forward: { en: 'Forward', it: 'Attaccante', es: 'Delantero', fr: 'Attaquant', de: 'Stürmer' },
};
const FOOT_NAMES: Record<string, Record<SupportedLocale, string>> = {
  r: { en: 'right foot', it: 'piede destro', es: 'pie derecho', fr: 'pied droit', de: 'rechter Fuß' },
  l: { en: 'left foot', it: 'piede sinistro', es: 'pie izquierdo', fr: 'pied gauche', de: 'linker Fuß' },
  b: { en: 'both feet', it: 'entrambi i piedi', es: 'ambas piernas', fr: 'les deux pieds', de: 'beidfüßig' },
};
const MONTHS: Record<SupportedLocale, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};
const NOW: Record<SupportedLocale, string> = { en: 'present', it: 'oggi', es: 'actualidad', fr: "aujourd'hui", de: 'heute' };
const AWARD_NAMES: Record<string, Record<SupportedLocale, string>> = {
  bd: { en: "Ballon d'Or", it: "Pallone d'Oro", es: 'Balón de Oro', fr: "Ballon d'or", de: "Ballon d'Or" },
  wp: { en: 'FIFA World Player', it: 'FIFA World Player', es: 'FIFA World Player', fr: 'FIFA World Player', de: 'FIFA-Weltfußballer' },
  gb: { en: 'World Cup Golden Ball', it: "Pallone d'oro del Mondiale", es: 'Balón de Oro del Mundial', fr: "Ballon d'or de la Coupe du monde", de: 'Goldener Ball der WM' },
  gs: { en: 'World Cup Golden Boot', it: "Scarpa d'oro del Mondiale", es: 'Bota de Oro del Mundial', fr: "Soulier d'or de la Coupe du monde", de: 'Goldener Schuh der WM' },
  es: { en: 'European Golden Shoe', it: "Scarpa d'oro europea", es: 'Bota de Oro europea', fr: "Soulier d'or européen", de: 'Europäischer Goldener Schuh' },
  ue: { en: 'UEFA Best Player in Europe', it: 'Miglior giocatore UEFA', es: 'Mejor jugador de la UEFA', fr: 'Meilleur joueur UEFA', de: 'UEFA-Spieler des Jahres' },
  gy: { en: 'Golden Boy', it: 'Golden Boy', es: 'Golden Boy', fr: 'Golden Boy', de: 'Golden Boy' },
};
const CLUBS_IN_COUNTRIES: Record<SupportedLocale, (clubs: number, countries: number) => string> = {
  en: (c, n) => `${c} ${c === 1 ? 'club' : 'clubs'} in ${n} ${n === 1 ? 'country' : 'countries'}`,
  it: (c, n) => `${c} club in ${n} ${n === 1 ? 'Paese' : 'Paesi'}`,
  es: (c, n) => `${c} ${c === 1 ? 'club' : 'clubes'} en ${n} ${n === 1 ? 'país' : 'países'}`,
  fr: (c, n) => `${c} ${c === 1 ? 'club' : 'clubs'} dans ${n} pays`,
  de: (c, n) => `${c} ${c === 1 ? 'Verein' : 'Vereine'} in ${n} ${n === 1 ? 'Land' : 'Ländern'}`,
};
const LAST_CLUB: Record<SupportedLocale, { current: string; last: string }> = {
  en: { current: 'Current club', last: 'Last club' },
  it: { current: 'Club attuale', last: 'Ultimo club' },
  es: { current: 'Club actual', last: 'Último club' },
  fr: { current: 'Club actuel', last: 'Dernier club' },
  de: { current: 'Aktueller Verein', last: 'Letzter Verein' },
};
const MAX_AWARDS_SHOWN = 2;

function birthDateText(date: string, year: number, locale: SupportedLocale): string {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date);
  if (!m) return String(year);
  const day = Number(m[3]);
  const month = MONTHS[locale][Number(m[2]) - 1];
  if (!month) return String(year);
  switch (locale) {
    case 'en': return `${month} ${day}, ${m[1]}`;
    case 'es': return `${day} de ${month} de ${m[1]}`;
    case 'de': return `${day}. ${month} ${m[1]}`;
    default: return `${day} ${month} ${m[1]}`;
  }
}

function heightText(cm: number, locale: SupportedLocale): string {
  const metres = (cm / 100).toFixed(2);
  return `${locale === 'en' ? metres : metres.replace('.', ',')} m`;
}

/** Gli indizi nell'ordine in cui si rivelano. I testi per il gruppo fisso sono gia' scritti (en/it). */
export function playerIdClues(item: PlayerIdItem, locale: SupportedLocale, currentYear: number): { key: PlayerClueKey; value: string }[] {
  if (item.fixedClues) return item.fixedClues.map((c) => ({ key: c.key, value: locale === 'it' ? c.it : c.en }));
  const bio = item.bio as PlayerBio;
  const country = bio.birthCountry && COUNTRY_NAMES[bio.birthCountry] ? ` (${COUNTRY_NAMES[bio.birthCountry][locale]})` : '';
  const place = locale === 'it' && bio.birthPlaceIt ? bio.birthPlaceIt : bio.birthPlace;
  const period = `${item.activeFrom}–${item.activeTo ?? NOW[locale]}`;
  const physique = [
    ROLE_NAMES[item.role ?? '']?.[locale],
    bio.heightCm ? heightText(bio.heightCm, locale) : null,
    FOOT_NAMES[bio.foot]?.[locale],
  ].filter(Boolean).join(' · ');
  const awards = bio.awards.slice(0, MAX_AWARDS_SHOWN)
    // Niente numero di volte: i conteggi di Wikidata sono incompleti (a Messi darebbero 2 Palloni d'Oro invece di 8).
    .map(([code]) => AWARD_NAMES[code]?.[locale] ?? null)
    .filter(Boolean);
  return [
    { key: 'nationality', value: COUNTRY_NAMES[item.nationality][locale] },
    { key: 'birthplace', value: `${place}${country} · ${birthDateText(bio.birthDate, item.birthYear as number, locale)}` },
    { key: 'era', value: period },
    { key: 'role', value: physique },
    { key: 'fact', value: [
      CLUBS_IN_COUNTRIES[locale](item.clubs ?? 0, Math.max(item.countries ?? 0, 1)),
      item.lastClub ? `${LAST_CLUB[locale][item.lastClubCurrent ? 'current' : 'last']}: ${item.lastClub}` : null,
      ...awards,
    ].filter(Boolean).join(' · ') },
  ];
}
