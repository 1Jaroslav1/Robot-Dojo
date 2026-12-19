import { describe, expect, it } from "vitest";
import {
  cross, det, dls, dot, identity, mat3Mul, mat4Mul, matAdd, matmul, matNorm, matScale, matSub, matVec,
  maxAbsDiff, normalize, norm, nullSpaceProjector, pinv, rowsOf, singularValues, solveLinear, svd,
  transpose, vadd, vec3, vscale, vsub, zeros, zerosVec, cloneMat,
} from "../../src/kin";
import { expectMatClose, mulberry32, randomVec } from "./helpers";

const rng = mulberry32(7);
const randMat = (m: number, n: number) => Array.from({ length: m }, () => randomVec(rng, n));

describe("vectors", () => {
  it("basic ops", () => {
    expect(vadd([1, 2, 3], [1, 1, 1])).toEqual([2, 3, 4]);
    expect(vsub([1, 2, 3], [1, 1, 1])).toEqual([0, 1, 2]);
    expect(vscale([1, 2], 2)).toEqual([2, 4]);
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(norm([3, 4])).toBe(5);
    expect(normalize([0, 0, 2])).toEqual([0, 0, 1]);
    expect(() => normalize([0, 0, 0])).toThrow();
    expect(vec3()).toEqual([0, 0, 0]);
    expect(zerosVec(2)).toEqual([0, 0]);
  });
});

describe("matrices", () => {
  it("products agree with the general matmul", () => {
    const A = randMat(3, 3), B = randMat(3, 3);
    expectMatClose(mat3Mul(A, B), matmul(A, B), 1e-15);
    const C = randMat(4, 4), D = randMat(4, 4);
    expectMatClose(mat4Mul(C, D), matmul(C, D), 1e-15);
    expect(() => matmul(randMat(2, 3), randMat(2, 3))).toThrow();
  });
  it("transpose, add, sub, scale, norms, rows", () => {
    const A = [[1, 2, 3], [4, 5, 6]];
    expect(transpose(A)).toEqual([[1, 4], [2, 5], [3, 6]]);
    expect(matAdd(A, A)).toEqual(matScale(A, 2));
    expect(matSub(A, A)).toEqual(zeros(2, 3));
    expect(matNorm([[3, 4]])).toBe(5);
    expect(maxAbsDiff(A, cloneMat(A))).toBe(0);
    expect(rowsOf(A, 1, 2)).toEqual([[4, 5, 6]]);
    expect(matVec(identity(3), [1, 2, 3])).toEqual([1, 2, 3]);
  });
  it("det: closed forms and LU agree; singular -> 0", () => {
    expect(det([])).toBe(1);
    expect(det([[2]])).toBe(2);
    expect(det([[1, 2], [3, 4]])).toBe(-2);
    const A = randMat(5, 5);
    // det(A·B) = det A · det B
    const B = randMat(5, 5);
    expect(det(matmul(A, B))).toBeCloseTo(det(A) * det(B), 10);
    const P = [[0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    expect(det(P)).toBe(-1);
    expect(det([[1, 2, 3, 4], [2, 4, 6, 8], [0, 1, 0, 0], [0, 0, 1, 0]])).toBe(0);
    expect(det([[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]])).toBe(0);
    expect(() => det([[1, 2]])).toThrow();
  });
  it("solveLinear for vectors and matrices", () => {
    const A = matAdd(randMat(4, 4), matScale(identity(4), 4));
    const x = randomVec(rng, 4);
    const sol = solveLinear(A, matVec(A, x));
    expectMatClose([sol], [x], 1e-12);
    const X = randMat(4, 2);
    expectMatClose(solveLinear(A, matmul(A, X)), X, 1e-12);
  });
});

describe("SVD family", () => {
  it("svd reconstructs wide and tall matrices with sorted singular values", () => {
    for (const [m, n] of [[3, 7], [6, 6], [7, 3]]) {
      const A = randMat(m, n);
      const { U, S, V } = svd(A);
      expect(S.length).toBe(Math.min(m, n));
      for (let k = 1; k < S.length; k++) expect(S[k]).toBeLessThanOrEqual(S[k - 1]);
      const US = U.map((r) => r.map((v, k) => v * S[k]));
      expectMatClose(matmul(US, transpose(V)), A, 1e-12);
      expect(singularValues(A)).toEqual(S);
    }
  });
  it("pinv satisfies the Penrose conditions (incl. rank-deficient)", () => {
    const A = randMat(3, 6);
    A[2] = vadd(A[0], A[1]); // rank 2
    const P = pinv(A);
    expectMatClose(matmul(matmul(A, P), A), A, 1e-12);
    expectMatClose(matmul(matmul(P, A), P), P, 1e-12);
    const AP = matmul(A, P);
    expectMatClose(AP, transpose(AP), 1e-12);
  });
  it("dls -> pinv as lambda -> 0, and lambda = 0 is pinv", () => {
    const J = randMat(3, 5);
    expectMatClose(dls(J, 0), pinv(J), 1e-15);
    expectMatClose(dls(J, 1e-8), pinv(J), 1e-9);
    // DLS formula Jᵀ(JJᵀ+λ²I)⁻¹ equals (JᵀJ+λ²I)⁻¹Jᵀ
    const l = 0.3;
    const JtJ = matAdd(matmul(transpose(J), J), matScale(identity(5), l * l));
    expectMatClose(dls(J, l), solveLinear(JtJ, transpose(J)), 1e-12);
  });
  it("null-space projector is idempotent and annihilated by J", () => {
    const J = randMat(3, 7);
    const N = nullSpaceProjector(J);
    expectMatClose(matmul(J, N), zeros(3, 7), 1e-12);
    expectMatClose(matmul(N, N), N, 1e-12);
    expectMatClose(nullSpaceProjector(J, pinv(J)), N, 0 + 1e-15);
  });
});
