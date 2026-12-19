/**
 * Seeded randomness and workspace sampling.
 */
import { type Vec3 } from "./linalg";
import { type Chain, eePosition, jointLimits } from "./chain";

export type RNG = () => number;

/** mulberry32: tiny seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): RNG {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform float in [lo, hi). */
export function randomUniform(rng: RNG, lo: number, hi: number): number {
  return lo + (hi - lo) * rng();
}

/** Uniform random configuration inside the joint limits; unlimited joints use [−π, π]. */
export function randomConfiguration(chain: Chain, rng: RNG): number[] {
  return jointLimits(chain).map((l) => {
    const lo = Number.isFinite(l.lower) ? l.lower : -Math.PI;
    const hi = Number.isFinite(l.upper) ? l.upper : Math.PI;
    return randomUniform(rng, lo, hi);
  });
}

export interface WorkspaceSample {
  /** Sampled configurations. */
  q: number[][];
  /** End-effector positions. */
  points: Vec3[];
}

/** Sample n random configurations and their end-effector points (seeded, reproducible). */
export function sampleWorkspace(chain: Chain, n: number, seed: number | RNG = 1): WorkspaceSample {
  const rng = typeof seed === "number" ? mulberry32(seed) : seed;
  const q: number[][] = [];
  const points: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const qk = randomConfiguration(chain, rng);
    q.push(qk);
    points.push(eePosition(chain, qk));
  }
  return { q, points };
}
