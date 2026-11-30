import type { SupportedLocale } from '../i18n/locales';

/** Thousands separator without relying on Intl (not complete on every Android/Hermes build). */
export function formatNumber(value: number, locale: SupportedLocale): string {
  const sep = locale === 'en' ? ',' : locale === 'fr' ? ' ' : '.';
  const digits = Math.round(value).toString();
  const negative = digits.startsWith('-');
  const body = negative ? digits.slice(1) : digits;
  return (negative ? '-' : '') + body.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}
