/** Fisher–Yates shuffle (mutates a copy). */
export function shuffle<T>(input: readonly T[], seed?: number): T[] {
  const arr = [...input];
  let random = seed != null ? mulberry32(seed) : Math.random;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const seeds = new Map<string, number>();

/** A new seed on every page load (refresh = new mix); in-app navigation keeps the same one. */
export function visitSeed(key = "home"): number {
  let seed = seeds.get(key);
  if (seed == null) {
    seed = (Math.random() * 0x100000000) >>> 0;
    seeds.set(key, seed);
  }
  return seed;
}

function mulberry32(a: number) {
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
