/** Matches calculateLevel() in services/quizResults and the checks in firestore.rules: 100 XP per level. */
export const XP_PER_LEVEL = 100;

export function levelProgress(xp: number | null, level: number | null) {
  const shownLevel = Math.max(1, level ?? 1);
  const inLevel = (xp ?? 0) % XP_PER_LEVEL;
  const fraction = Math.max(0, Math.min(1, inLevel / XP_PER_LEVEL));
  return { shownLevel, nextLevel: shownLevel + 1, xpToNext: XP_PER_LEVEL - inLevel, fraction };
}
