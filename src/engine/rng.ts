/**
 * The one source of randomness. mulberry32: a 32-bit state that lives in `GameState.rng`, so a
 * saved game resumes with exactly the same future. Nothing else in the engine may use randomness.
 */

/** A holder with an `rng` number, normally the GameState draft. */
export interface RngHolder {
  rng: number;
}

/** Next float in [0, 1). Advances `holder.rng`. */
export function nextFloat(holder: RngHolder): number {
  holder.rng = (holder.rng + 0x6d2b79f5) | 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Integer in [min, max] inclusive. */
export function nextInt(holder: RngHolder, min: number, max: number): number {
  return min + Math.floor(nextFloat(holder) * (max - min + 1));
}

/** True with probability `p`. */
export function chance(holder: RngHolder, p: number): boolean {
  return nextFloat(holder) < p;
}

/** A uniformly random element. */
export function pick<T>(holder: RngHolder, items: readonly T[]): T {
  return items[Math.floor(nextFloat(holder) * items.length)];
}

/** A random index by weight (weights are non-negative). Returns -1 if all are zero. */
export function weightedIndex(holder: RngHolder, weights: readonly number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return -1;
  let r = nextFloat(holder) * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

/** Turns any seed number into a well-mixed initial state. */
export function seedToState(seed: number): number {
  const holder: RngHolder = { rng: seed | 0 };
  nextFloat(holder);
  nextFloat(holder);
  return holder.rng;
}
