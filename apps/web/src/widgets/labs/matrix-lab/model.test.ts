import { describe, expect, it } from "vitest";
import { DEFAULTS, LIMIT, compose, conditioning, csvColumns, defaultsFor, inverse2, isSingular, mapPoints, normalizeMode, UNIT_SQUARE, validate } from "./model";

const close = (a: number[][], b: number[][]) => a.forEach((r, i) => r.forEach((x, j) => expect(x).toBeCloseTo(b[i][j], 9)));

describe("matrix-lab model", () => {
  it("maps content aliases and unknown modes", () => {
    expect(normalizeMode("composition")).toBe("product");
    expect(normalizeMode("det")).toBe("determinant");
    expect(normalizeMode("conditioning")).toBe("inverse");
    expect(normalizeMode("inverse")).toBe("inverse");
    expect(normalizeMode("nope")).toBe("product");
    expect(normalizeMode(undefined)).toBe("product");
  });

  it("starts each figure with its own matrices", () => {
    expect(defaultsFor("")).toEqual(DEFAULTS);
    expect(defaultsFor("determinant")).toMatchObject({ mode: "determinant", a11: 1.5 });
    expect(defaultsFor("conditioning").mode).toBe("inverse");
  });

  it("validate clamps entries and fixes the mode", () => {
    expect(validate({ ...DEFAULTS, mode: "det", a11: 9, b22: -9, x1: Number.NaN })).toMatchObject({ mode: "determinant", a11: LIMIT, b22: -LIMIT, x1: 0 });
  });

  it("composes as in the lesson's worked example: A = rotation by 90°, B = stretch y", () => {
    const { ab, ba, commutator } = compose([[0, -1], [1, 0]], [[1, 0], [0, 2]]);
    close(ab, [[0, -2], [1, 0]]);
    close(ba, [[0, -1], [2, 0]]);
    expect(commutator).toBeCloseTo(Math.SQRT2, 12);
    expect(compose([[2, 0], [0, 3]], [[1, 0], [0, 5]]).commutator).toBe(0);
  });

  it("maps the unit square corner by corner", () => {
    expect(mapPoints([[0, -2], [1, 0]], UNIT_SQUARE)[2]).toEqual([-2, 1]);
  });

  it("inverts by the adjugate formula and refuses a singular matrix", () => {
    close(inverse2([[0, -2], [1, 0]])!, [[0, 1], [-0.5, 0]]);
    expect(inverse2([[1, 2], [2, 4]])).toBeNull();
    expect(isSingular([[1, 2], [2, 4]])).toBe(true);
    expect(isSingular([[1, 0], [0, 0.1]])).toBe(false);
  });

  it("lays numbers and matrices out as one-row CSV columns", () => {
    expect(csvColumns({ A: [[1, 2], [3, 4]], det: -2 })).toEqual([
      { name: "A11", values: [1] },
      { name: "A12", values: [2] },
      { name: "A21", values: [3] },
      { name: "A22", values: [4] },
      { name: "det", values: [-2] },
    ]);
  });

  it("condition number: 1 for a rotation, infinite when singular, large when nearly singular", () => {
    expect(conditioning([[0, -1], [1, 0]]).kappa).toBeCloseTo(1, 9);
    expect(conditioning([[1, 2], [2, 4]]).kappa).toBe(Infinity);
    expect(conditioning([[1, 1], [1, 1 + 1e-10]]).digitsLost).toBeGreaterThan(9);
  });
});
