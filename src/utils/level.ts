/**
 * Level curve (keep in sync with calculateLevel() in services/quizResults and xpStart() in firestore.rules):
 * the XP needed for one level grows every LEVELS_PER_TIER levels.
 * Levels 1-5 cost 200 XP each, levels 6-10 cost 250, levels 11-15 cost 300, and so on (+50 per tier).
 */
export const LEVELS_PER_TIER = 5;
export const BASE_LEVEL_COST = 200;
export const TIER_COST_STEP = 50;

/** XP needed to go from `level` to `level + 1`. */
export function levelCost(level: number): number {
  const tier = Math.floor((Math.max(1, level) - 1) / LEVELS_PER_TIER);
  return BASE_LEVEL_COST + TIER_COST_STEP * tier;
}

/** Total XP at which `level` starts (level 1 starts at 0). */
export function levelStartXp(level: number): number {
  const l = Math.max(1, Math.floor(level));
  const tier = Math.floor((l - 1) / LEVELS_PER_TIER);
  const rest = l - 1 - tier * LEVELS_PER_TIER;
  const fullTiers = LEVELS_PER_TIER * (BASE_LEVEL_COST * tier + (TIER_COST_STEP * tier * (tier - 1)) / 2);
  return fullTiers + rest * levelCost(l);
}

export function levelFromXp(totalXp: number): number {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (levelStartXp(level + 1) <= xp) level += 1;
  return level;
}

export function levelProgress(xp: number | null, level: number | null) {
  const totalXp = Math.max(0, xp ?? 0);
  const shownLevel = xp != null ? levelFromXp(totalXp) : Math.max(1, level ?? 1);
  const start = levelStartXp(shownLevel);
  const span = levelCost(shownLevel);
  const inLevel = Math.max(0, Math.min(span, totalXp - start));
  return { shownLevel, nextLevel: shownLevel + 1, xpToNext: span - inLevel, fraction: Math.max(0, Math.min(1, inLevel / span)) };
}
