/** A small seeded generator for the bots' own choices (separate from the game's generator). */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Try tuning numbers without editing the file: `TUNE=baseTraction=12,tractionDragScale=2000 npm run sim` (dotted names reach into tables: `roundHardness.preseed=-0.2`). */
export function applyTuning(T: object): void {
  for (const part of (process.env.TUNE ?? '').split(',').filter(Boolean)) {
    const [key, value] = part.split('=');
    const path = key.split('.');
    let obj = T as Record<string, unknown>;
    for (const p of path.slice(0, -1)) obj = obj[p] as Record<string, unknown>;
    obj[path[path.length - 1]] = Number(value);
  }
}
