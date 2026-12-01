/**
 * Random source for building quiz rounds. Normally it is Math.random; inside withSeed() it becomes a
 * deterministic generator so two players of a duel get exactly the same questions and answer options.
 */
let source: () => number = Math.random;

/** FNV-1a hash of the seed text, then mulberry32. */
function seededSource(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rand(): number {
  return source();
}

/** Runs `fn` (synchronously) with a deterministic random source derived from `seed`. */
export function withSeed<T>(seed: string, fn: () => T): T {
  const previous = source;
  source = seededSource(seed);
  try {
    return fn();
  } finally {
    source = previous;
  }
}
