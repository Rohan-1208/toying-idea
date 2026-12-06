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

/** Stable-ish per-tab visit seed so a page remount keeps the same shuffle until refresh. */
export function visitSeed(key = "ti_visit_seed"): number {
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return Number(existing) || Date.now();
    const next = (Date.now() ^ (Math.random() * 0x100000000)) >>> 0;
    sessionStorage.setItem(key, String(next));
    return next;
  } catch {
    return Date.now();
  }
}

function mulberry32(a: number) {
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
