import type { SupportedLocale } from '../i18n/locales';
import type { Localized } from './challenges';

/**
 * Fatto del giorno scelto dalla data del calendario ("accadde oggi").
 * Ordine: fatto scritto a mano per quel giorno (campo md = 'MM-GG'), poi uno di quelli generati dai dati (oggi.json),
 * poi il giorno piu' vicino che ne ha uno.
 */
export type AutoFact = { y: number; q: string; n: Partial<Record<SupportedLocale, string>> };   // y = anno, q = id Wikidata, n = nomi
export type AutoFacts = Record<string, AutoFact[]>;
export type HandFact = { year: number; md?: string; title: Localized; text: Localized };
export type DailyFactLike = {
  id: string; category: string; eventDate: string; title: string; titleEn: string;
  description: string; descriptionEn: string; sourceUrl: string; imageUrl?: string;
};

const LANGS: SupportedLocale[] = ['it', 'en', 'es', 'fr', 'de'];
const MONTHS: Record<SupportedLocale, string[]> = {
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};

export function dateText(y: number, m: number, d: number, l: SupportedLocale): string {
  const mese = MONTHS[l][m - 1];
  const yy = y > 0 ? String(y) : ({ it: `${-y} a.C.`, en: `${-y} BC`, es: `${-y} a. C.`, fr: `${-y} av. J.-C.`, de: `${-y} v. Chr.` }[l]);
  switch (l) {
    case 'it': return `${d === 1 ? '1°' : d} ${mese} ${yy}`;
    case 'en': return `${mese} ${d}, ${yy}`;
    case 'es': return `${d} de ${mese} de ${yy}`;
    case 'fr': return `${d === 1 ? '1er' : d} ${mese} ${yy}`;
    default: return `${d}. ${mese} ${yy}`;
  }
}

const TITLE: Record<SupportedLocale, (n: string) => string> = {
  it: n => `Nasce ${n}`, en: n => `${n} is born`, es: n => `Nace ${n}`, fr: n => `Naissance de ${n}`, de: n => `${n} wird geboren`,
};
function autoText(a: AutoFact, m: number, d: number, l: SupportedLocale): { title: string; text: string } {
  const n = a.n[l] || a.n.en || a.q;
  const when = dateText(a.y, m, d, l);
  const text = {
    it: `${d === 8 || d === 11 ? 'L’' : 'Il '}${when} nasce ${n}.`, en: `On ${when}, ${n} is born.`, es: `El ${when} nace ${n}.`,
    fr: `Le ${when} naît ${n}.`, de: `Am ${when} wird ${n} geboren.`,
  }[l];
  return { title: TITLE[l](n), text };
}

const keyOf = (m: number, d: number) => `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const dayIndex = (m: number, d: number) => Math.round((Date.UTC(2000, m - 1, d) - Date.UTC(2000, 0, 1)) / 86400000);

function nearestKey(m: number, d: number, has: (k: string) => boolean): string | null {
  const base = dayIndex(m, d);
  for (let delta = 0; delta <= 183; delta++) {
    for (const sign of delta === 0 ? [1] : [-1, 1]) {
      const t = new Date(Date.UTC(2000, 0, 1 + (((base + sign * delta) % 366) + 366) % 366));
      const k = keyOf(t.getUTCMonth() + 1, t.getUTCDate());
      if (has(k)) return k;
    }
  }
  return null;
}

function pick<T>(list: T[] | undefined, year: number): T | null {
  return list?.length ? list[year % list.length] : null;
}

/** "Oggi nel mondo / nel calcio": il fatto del giorno del calendario. */
export function pickFactByDate<T extends HandFact>(hand: T[], auto: AutoFacts, now: Date = new Date()): HandFact {
  const m = now.getMonth() + 1, d = now.getDate(), year = now.getFullYear();
  const has = (k: string) => hand.some(f => f.md === k) || !!auto[k]?.length;
  const k = has(keyOf(m, d)) ? keyOf(m, d) : nearestKey(m, d, has);
  if (k) {
    const hs = hand.filter(f => f.md === k);
    if (hs.length) return hs[year % hs.length];
    const a = pick(auto[k], year);
    if (a) {
      const [mm, dd] = k.split('-').map(Number);
      const title = {} as Localized, text = {} as Localized;
      for (const l of LANGS) { const t = autoText(a, mm, dd, l); title[l] = t.title; text[l] = t.text; }
      return { year: a.y, md: k, title, text };
    }
  }
  return hand.find(f => f.md) ?? hand[0];
}

// eventDate che finisce per -01-01 vuol dire "anno noto, giorno no": non vale come giorno del calendario
const mdOf = (f: DailyFactLike) => (f.eventDate.endsWith('-01-01') ? '' : f.eventDate.slice(-5));

/** Fatto del premio giornaliero per una data (mese 1-12, giorno 1-31). */
export function pickDailyFactByDate<T extends DailyFactLike>(hand: T[], auto: AutoFacts, category: string, m: number, d: number, year: number): DailyFactLike {
  const has = (k: string) => hand.some(f => mdOf(f) === k) || !!auto[k]?.length;
  const k = has(keyOf(m, d)) ? keyOf(m, d) : nearestKey(m, d, has);
  if (k) {
    const hs = hand.filter(f => mdOf(f) === k);
    if (hs.length) return hs[year % hs.length];
    const a = pick(auto[k], year);
    if (a) {
      const [mm, dd] = k.split('-').map(Number);
      const it = autoText(a, mm, dd, 'it'), en = autoText(a, mm, dd, 'en');
      return {
        id: `auto-${a.q}`, category,
        eventDate: `${a.y < 0 ? '-' : ''}${String(Math.abs(a.y)).padStart(4, '0')}-${k}`,
        title: it.title, titleEn: en.title, description: it.text, descriptionEn: en.text,
        sourceUrl: `https://www.wikidata.org/wiki/${a.q}`,
      };
    }
  }
  return hand[0];
}
