import type { SupportedLocale } from '../i18n/locales';

/** Livello da cui parte ogni fascia di titoli (1-5, 6-10, 11-30, 31-50, 51-70, 71-90, oltre 90). Il titolo si calcola dal livello: non si salva da nessuna parte. */
export const LEVEL_TITLE_STARTS = [1, 6, 11, 31, 51, 71, 91];

/** Titoli per fascia, nell'ordine it, en, es, fr, de. */
const TITLES: string[][] = [
  ['Esordiente', 'Rookie', 'Debutante', 'Débutant', 'Neuling'],
  ['Promessa', 'Rising star', 'Promesa', 'Espoir', 'Talent'],
  ['Titolare', 'Starter', 'Titular', 'Titulaire', 'Stammspieler'],
  ['Capitano', 'Captain', 'Capitán', 'Capitaine', 'Kapitän'],
  ['Campione', 'Champion', 'Campeón', 'Champion', 'Meister'],
  ['Leggenda', 'Legend', 'Leyenda', 'Légende', 'Legende'],
  ['Hall of famer', 'Hall of famer', 'Hall of famer', 'Hall of famer', 'Hall of famer'],
];
const LANG_INDEX: Record<SupportedLocale, number> = { it: 0, en: 1, es: 2, fr: 3, de: 4 };

export function levelTier(level: number): number {
  const l = Math.max(1, Math.floor(level));
  let tier = 0;
  while (tier + 1 < LEVEL_TITLE_STARTS.length && l >= LEVEL_TITLE_STARTS[tier + 1]) tier += 1;
  return tier;
}

export function levelTitle(level: number, locale: SupportedLocale): string {
  return TITLES[levelTier(level)][LANG_INDEX[locale] ?? 1];
}

/** Titolo di una fascia (0 = la prima). */
export function levelTierTitle(tier: number, locale: SupportedLocale): string {
  return TITLES[Math.max(0, Math.min(TITLES.length - 1, tier))][LANG_INDEX[locale] ?? 1];
}
