import { Matrix4, Quaternion } from "three";

/** rd-core Mat4 (row-major number[][]) → three.js Matrix4. */
export function toMatrix4(T: ArrayLike<number>[], out: Matrix4 = new Matrix4()): Matrix4 {
  return out.set(T[0][0], T[0][1], T[0][2], T[0][3], T[1][0], T[1][1], T[1][2], T[1][3], T[2][0], T[2][1], T[2][2], T[2][3], 0, 0, 0, 1);
}

/** Rotation (3×3 rows, may be non-orthonormal) + position → Matrix4. */
export function poseMatrix(C: ArrayLike<number>[], p: ArrayLike<number> = [0, 0, 0], out: Matrix4 = new Matrix4()): Matrix4 {
  return out.set(C[0][0], C[0][1], C[0][2], p[0], C[1][0], C[1][1], C[1][2], p[1], C[2][0], C[2][1], C[2][2], p[2], 0, 0, 0, 1);
}

/** Orthonormal 3×3 rows → three.js Quaternion. */
export function toQuaternion(C: ArrayLike<number>[], out: Quaternion = new Quaternion()): Quaternion {
  return out.setFromRotationMatrix(poseMatrix(C));
}

/** 9 numbers row-major ↔ rows. */
export function rows3(flat: ArrayLike<number>): number[][] {
  return [
    [flat[0], flat[1], flat[2]],
    [flat[3], flat[4], flat[5]],
    [flat[6], flat[7], flat[8]],
  ];
}
export function flat3(C: ArrayLike<number>[]): number[] {
  return [C[0][0], C[0][1], C[0][2], C[1][0], C[1][1], C[1][2], C[2][0], C[2][1], C[2][2]];
}
