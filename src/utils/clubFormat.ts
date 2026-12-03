/**
 * Club e stadi del database Wikidata (kk-data/generated/wikidata-clubs) nel formato usato dai quiz Club ID e Stadium ID,
 * con la traduzione dei colori e dei Paesi nelle lingue dell'app.
 */
import { COUNTRY_NAMES } from './countryNames';
import type { SupportedLocale } from '../i18n/locales';

export type CompactClub = {
  i: string; n: string; p: string; v: number | null; g: string; f: number; k: string[]; c: string; ci?: string; w: number; s: string;
};
export type CompactStadium = {
  i: string; n: string; p: string; v: number | null; g: string; a: number; k: number; c: string; ci?: string; b: string[]; w?: number;
};

export const CLUB_ID_PREFIX = 'wk-';
export const STADIUM_ID_PREFIX = 'ws-';

/** Un club pronto per il quiz. I club del gruppo fisso (senza dati scaricati) hanno `colorsText` e il Paese al posto del campionato. */
export type ClubItem = {
  id: string;
  name: string;
  country: string;
  league: string;
  founded: number;
  colors: string[];
  colorsText?: { en: string; it: string };
  city: string;
  cityIt?: string;
  points: number;
  /** Pagine Wikipedia: misura quanto il club e' noto. */
  links?: number;
};

export type StadiumItem = {
  id: string;
  name: string;
  country: string;
  league: string;
  opened: number;
  capacity: number;
  city: string;
  cityIt?: string;
  /** Pagine Wikipedia del club piu' noto che ci gioca: misura quanto lo stadio e' noto. */
  fame?: number;
  /** Solo gruppo fisso: testo gia' scritto ("circa 90.000 posti"). */
  capacityText?: { en: string; it: string };
};

/** Punti di un club: piu' e' noto (pagine Wikipedia) meno vale. */
export function clubPoints(links: number): number {
  return links >= 80 ? 100 : links >= 55 ? 150 : links >= 40 ? 200 : 250;
}

/** Fascia di difficolta' da quanto e' noto (pagine Wikipedia): 0 facile (noto), 1 media, 2 difficile. Senza dato: media. */
export function fameTier(links: number | undefined): 0 | 1 | 2 {
  if (links === undefined) return 1;
  return links >= 55 ? 0 : links >= 38 ? 1 : 2;
}
/** Quanta parte di un giro viene da ogni fascia (facili, medi, difficili). Gli stadi sono piu' duri, quindi piu' facili. */
export const CLUB_MIX = [0.5, 0.3, 0.2];
export const STADIUM_MIX = [0.6, 0.3, 0.1];
/** Moltiplicatore dei punti di uno stadio: piu' e' raro, piu' vale. */
export const STADIUM_TIER_POINTS = [1, 1.2, 1.4];

export function expandClubs(list: CompactClub[]): ClubItem[] {
  return list.map((c) => ({
    id: CLUB_ID_PREFIX + c.i, name: c.n, country: c.p, league: c.g, founded: c.f, colors: c.k,
    city: c.c, cityIt: c.ci, points: clubPoints(c.w), links: c.w,
  }));
}

export function expandStadiums(list: CompactStadium[]): StadiumItem[] {
  return list.map((s) => ({
    id: STADIUM_ID_PREFIX + s.i, name: s.n, country: s.p, league: s.g, opened: s.a, capacity: s.k, city: s.c, cityIt: s.ci, fame: s.w,
  }));
}

const COLOR_NAMES: Record<string, Record<SupportedLocale, string>> = {
  white: { en: 'white', it: 'bianco', es: 'blanco', fr: 'blanc', de: 'Weiß' },
  red: { en: 'red', it: 'rosso', es: 'rojo', fr: 'rouge', de: 'Rot' },
  blue: { en: 'blue', it: 'blu', es: 'azul', fr: 'bleu', de: 'Blau' },
  black: { en: 'black', it: 'nero', es: 'negro', fr: 'noir', de: 'Schwarz' },
  yellow: { en: 'yellow', it: 'giallo', es: 'amarillo', fr: 'jaune', de: 'Gelb' },
  green: { en: 'green', it: 'verde', es: 'verde', fr: 'vert', de: 'Grün' },
  'navy blue': { en: 'navy blue', it: 'blu scuro', es: 'azul marino', fr: 'bleu marine', de: 'Dunkelblau' },
  'sky blue': { en: 'sky blue', it: 'azzurro', es: 'celeste', fr: 'bleu ciel', de: 'Himmelblau' },
  maroon: { en: 'maroon', it: 'granata', es: 'granate', fr: 'grenat', de: 'Weinrot' },
  purple: { en: 'purple', it: 'viola', es: 'morado', fr: 'violet', de: 'Lila' },
  orange: { en: 'orange', it: 'arancione', es: 'naranja', fr: 'orange', de: 'Orange' },
  gold: { en: 'gold', it: 'oro', es: 'dorado', fr: 'or', de: 'Gold' },
  pink: { en: 'pink', it: 'rosa', es: 'rosa', fr: 'rose', de: 'Rosa' },
  grey: { en: 'grey', it: 'grigio', es: 'gris', fr: 'gris', de: 'Grau' },
  brown: { en: 'brown', it: 'marrone', es: 'marrón', fr: 'marron', de: 'Braun' },
};
const AND: Record<SupportedLocale, string> = { en: 'and', it: 'e', es: 'y', fr: 'et', de: 'und' };

function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** "Rosso e bianco", "Red, white and black"... Per i club del gruppo fisso usa il testo gia' scritto. */
export function colorsText(club: ClubItem, locale: SupportedLocale): string {
  if (club.colors.length === 0 && club.colorsText) return locale === 'it' ? club.colorsText.it : club.colorsText.en;
  const names = club.colors.map((c) => COLOR_NAMES[c]?.[locale] ?? c);
  const joined = names.length <= 1 ? names.join('')
    : `${names.slice(0, -1).join(', ')} ${AND[locale]} ${names[names.length - 1]}`;
  return capitalize(joined);
}

/** Nome del Paese dal codice; un testo che non e' un codice (gruppo fisso) resta com'e'. */
export function countryName(code: string, locale: SupportedLocale): string {
  return COUNTRY_NAMES[code]?.[locale] ?? code;
}

/** "Serie B (Italia)". Per il gruppo fisso il campionato e' gia' il solo Paese. */
export function leagueLabel(item: { league: string; country: string }, locale: SupportedLocale): string {
  if (!COUNTRY_NAMES[item.country]) return item.league;
  return `${item.league} (${countryName(item.country, locale)})`;
}

export function cityName(item: { city: string; cityIt?: string }, locale: SupportedLocale): string {
  return locale === 'it' && item.cityIt ? item.cityIt : item.city;
}

const SEATS: Record<SupportedLocale, { sep: string; word: string }> = {
  en: { sep: ',', word: 'seats' }, it: { sep: '.', word: 'posti' }, es: { sep: '.', word: 'plazas' },
  fr: { sep: ' ', word: 'places' }, de: { sep: '.', word: 'Plätze' },
};

/** "74.310 posti", "74,310 seats"... */
export function capacityText(stadium: StadiumItem, locale: SupportedLocale): string {
  if (!stadium.capacity && stadium.capacityText) return locale === 'it' ? stadium.capacityText.it : stadium.capacityText.en;
  const { sep, word } = SEATS[locale];
  return `${String(Math.round(stadium.capacity)).replace(/\B(?=(\d{3})+(?!\d))/g, sep)} ${word}`;
}
