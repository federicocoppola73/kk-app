/** Bonus XP for completing the daily challenge (must match dailyBonus() in firestore.rules). */
export const DAILY_BONUS_XP = 50;

/** Local calendar day, e.g. "2026-12-01". */
export function todayKey(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * The daily result has a fixed ID per day: a second attempt on the same day finds the document
 * already there, so the bonus can be claimed only once (and firestore.rules refuse a second write).
 */
export function dailyResultId(dayKey: string = todayKey()): string {
  return `daily_${dayKey}`;
}
