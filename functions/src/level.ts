/** Stessa curva dei livelli dell'app (src/utils/level.ts) e delle regole (xpStart): tenerle allineate. */
const LEVELS_PER_TIER = 5;
const BASE_LEVEL_COST = 200;
const TIER_COST_STEP = 50;

function levelCost(level: number): number {
  const tier = Math.floor((Math.max(1, level) - 1) / LEVELS_PER_TIER);
  return BASE_LEVEL_COST + TIER_COST_STEP * tier;
}

function levelStartXp(level: number): number {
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
