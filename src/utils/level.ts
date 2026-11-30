/** Matches calculateLevel() in services/quizResults: 100 XP per level. */
export const XP_PER_LEVEL = 100;
/** The mockup shows "Livello 8 di 20": the cap is for display only, the backend has no level cap. */
export const MAX_LEVEL_DISPLAY = 20;

export function levelProgress(xp: number | null, level: number | null) {
  const safeLevel = Math.max(1, level ?? 1);
  const shownLevel = Math.min(safeLevel, MAX_LEVEL_DISPLAY);
  const fraction = safeLevel >= MAX_LEVEL_DISPLAY ? 1 : Math.max(0, Math.min(1, ((xp ?? 0) % XP_PER_LEVEL) / XP_PER_LEVEL));
  return { shownLevel, maxLevel: MAX_LEVEL_DISPLAY, fraction };
}
