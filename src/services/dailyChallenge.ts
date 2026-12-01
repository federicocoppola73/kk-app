const pad = (n: number) => String(n).padStart(2, '0');
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Local calendar day, e.g. "2026-12-01". */
export function todayKey(now: Date = new Date()): string {
  return fmt(now);
}

/** Monday (local time) of the week containing `now`, e.g. "2026-11-30". It identifies the week. */
export function weekKey(now: Date = new Date()): string {
  const day = (now.getDay() + 6) % 7; // Monday = 0
  return fmt(new Date(now.getFullYear(), now.getMonth(), now.getDate() - day));
}

/** IDs of the one-time bonus documents (users/{uid}/bonuses/{id}); firestore.rules validate the same patterns. */
export const dailyBonusId = (day: string = todayKey()) => `daily_${day}`;
export const weeklyBonusId = (week: string, missionId: string) => `weekly_${week}_${missionId}`;
