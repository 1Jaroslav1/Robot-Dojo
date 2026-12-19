/**
 * Homogeneous transforms T_AB = [[C_AB, _A r_AB], [0, 1]] (DECISIONS P1, P4).
 */
import { type Mat3, type Mat4, type Vec3, identity, mat4Mul } from "./linalg";
import { eulerZYXToRotmat, rotX, rotZ } from "./rotations";

export function makeT(C: Mat3 = identity(3), r: Vec3 = [0, 0, 0]): Mat4 {
  return [
    [C[0][0], C[0][1], C[0][2], r[0]],
    [C[1][0], C[1][1], C[1][2], r[1]],
    [C[2][0], C[2][1], C[2][2], r[2]],
    [0, 0, 0, 1],
  ];
}

/** Rotation block C of T. */
export function rotationOf(T: Mat4): Mat3 {
  return [T[0].slice(0, 3), T[1].slice(0, 3), T[2].slice(0, 3)];
}

/** Translation r of T. */
export function translationOf(T: Mat4): Vec3 {
  return [T[0][3], T[1][3], T[2][3]];
}

/** Closed-form inverse [[Cᵀ, −Cᵀr], [0, 1]] (never numeric inversion). */
export function invT(T: Mat4): Mat4 {
  const T_: Mat4 = [
    [T[0][0], T[1][0], T[2][0], 0],
    [T[0][1], T[1][1], T[2][1], 0],
    [T[0][2], T[1][2], T[2][2], 0],
    [0, 0, 0, 1],
  ];
  for (let i = 0; i < 3; i++) T_[i][3] = -(T_[i][0] * T[0][3] + T_[i][1] * T[1][3] + T_[i][2] * T[2][3]);
  return T_;
}

/** T_1·T_2·…·T_k (identity for no arguments). */
export function composeT(...Ts: Mat4[]): Mat4 {
  let R = identity(4);
  for (const T of Ts) R = mat4Mul(R, T);
  return R;
}

/** _A p = T_AB · _B p for a point (rotation + translation). */
export function transformPoint(T: Mat4, p: Vec3): Vec3 {
  return [0, 1, 2].map((i) => T[i][0] * p[0] + T[i][1] * p[1] + T[i][2] * p[2] + T[i][3]);
}

/** Rotation-only mapping of a free vector. */
export function transformVector(T: Mat4, v: Vec3): Vec3 {
  return [0, 1, 2].map((i) => T[i][0] * v[0] + T[i][1] * v[1] + T[i][2] * v[2]);
}

export function transl(x: number, y: number, z: number): Mat4 {
  return makeT(identity(3), [x, y, z]);
}

/** URDF origin: translation xyz then fixed-axis roll–pitch–yaw, C = Rz(yaw)·Ry(pitch)·Rx(roll). */
export function originToT(xyz: Vec3 = [0, 0, 0], rpy: Vec3 = [0, 0, 0]): Mat4 {
  // Fixed-axis RPY equals ZYX Euler with χ = (yaw, pitch, roll).
  return makeT(eulerZYXToRotmat([rpy[2], rpy[1], rpy[0]]), xyz);
}

/** Classic DH link transform Rz(θ)·Tz(d)·Tx(a)·Rx(α). */
export function dhTransform(a: number, alpha: number, d: number, theta: number): Mat4 {
  const ct = Math.cos(theta), st = Math.sin(theta), ca = Math.cos(alpha), sa = Math.sin(alpha);
  return [
    [ct, -st * ca, st * sa, a * ct],
    [st, ct * ca, -ct * sa, a * st],
    [0, sa, ca, d],
    [0, 0, 0, 1],
  ];
}

/** Modified (Craig) DH link transform Rx(α_{i−1})·Tx(a_{i−1})·Rz(θ_i)·Tz(d_i). */
export function modifiedDhTransform(aPrev: number, alphaPrev: number, d: number, theta: number): Mat4 {
  return composeT(makeT(rotX(alphaPrev), [aPrev, 0, 0]), makeT(rotZ(theta), [0, 0, d]));
}

// ---------------------------------------------------------------- frame tree

export interface FrameSpec {
  name: string;
  /** Parent frame name, or null for a frame attached to the world. */
  parent: string | null;
  /** T_parent,frame. */
  T: Mat4;
}

/**
 * Resolve a tree of named frames into world transforms T_world,frame.
 * Throws on unknown parents or cycles. "world" is implicit (identity).
 */
export function frameTreeWorldTransforms(frames: FrameSpec[]): Record<string, Mat4> {
  const byName = new Map<string, FrameSpec>();
  for (const f of frames) {
    if (byName.has(f.name)) throw new Error(`frame tree: duplicate frame "${f.name}"`);
    byName.set(f.name, f);
  }
  const out: Record<string, Mat4> = { world: identity(4) };
  const visiting = new Set<string>();
  const resolve = (name: string): Mat4 => {
    if (out[name]) return out[name];
    const f = byName.get(name);
    if (!f) throw new Error(`frame tree: unknown frame "${name}"`);
    if (visiting.has(name)) throw new Error(`frame tree: cycle at "${name}"`);
    visiting.add(name);
    const parentT = f.parent === null ? identity(4) : resolve(f.parent);
    visiting.delete(name);
    out[name] = mat4Mul(parentT, f.T);
    return out[name];
  };
  for (const f of frames) resolve(f.name);
  return out;
}

/** T_AB from world transforms: T_AB = T_WA⁻¹ · T_WB. */
export function relativeTransform(world: Record<string, Mat4>, a: string, b: string): Mat4 {
  const Ta = world[a];
  const Tb = world[b];
  if (!Ta || !Tb) throw new Error(`relativeTransform: unknown frame "${!Ta ? a : b}"`);
  return mat4Mul(invT(Ta), Tb);
}
