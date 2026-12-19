import { type Mat, type Quat, type RNG, maxAbsDiff, mulberry32, quatToRotmat } from "../../src/kin";

/** Uniform random unit quaternion (Shoemake). */
export function randomQuat(rng: RNG): Quat {
  const u1 = rng();
  const u2 = rng() * 2 * Math.PI;
  const u3 = rng() * 2 * Math.PI;
  const a = Math.sqrt(1 - u1);
  const b = Math.sqrt(u1);
  return [a * Math.cos(u2), a * Math.sin(u2), b * Math.cos(u3), b * Math.sin(u3)];
}

export function randomRotation(rng: RNG): Mat {
  return quatToRotmat(randomQuat(rng));
}

export function randomVec(rng: RNG, n: number, scale = 1): number[] {
  return Array.from({ length: n }, () => (2 * rng() - 1) * scale);
}

export function expectMatClose(A: Mat, B: Mat, tol: number): void {
  const d = maxAbsDiff(A, B);
  if (!(d <= tol)) throw new Error(`matrices differ by ${d} (tol ${tol})`);
}

export function expectVecClose(a: number[], b: number[], tol: number): void {
  expectMatClose([a], [b], tol);
}

export { mulberry32 };
