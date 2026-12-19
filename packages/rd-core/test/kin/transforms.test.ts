import { describe, expect, it } from "vitest";
import {
  composeT, dhTransform, frameTreeWorldTransforms, identity, invT, makeT, mat4Mul, matmul, modifiedDhTransform,
  originToT, relativeTransform, rotX, rotY, rotZ, rotationOf, transformPoint, transformVector, transl,
  translationOf, eulerZYXToRotmat,
} from "../../src/kin";
import { expectMatClose, expectVecClose, mulberry32, randomRotation, randomVec } from "./helpers";

describe("homogeneous transforms", () => {
  it("T·p for given numbers (T1.2 L1)", () => {
    const T = makeT(rotZ(Math.PI / 2), [1, 2, 3]);
    expectVecClose(transformPoint(T, [1, 0, 0]), [1, 3, 3], 1e-15);
    expectVecClose(transformVector(T, [1, 0, 0]), [0, 1, 0], 1e-15);
    expect(rotationOf(T)).toEqual(rotZ(Math.PI / 2));
    expect(translationOf(T)).toEqual([1, 2, 3]);
    expect(makeT()).toEqual(identity(4));
  });
  it("T·T⁻¹ = I and T⁻¹·T = I (closed form)", () => {
    const rng = mulberry32(17);
    for (let k = 0; k < 200; k++) {
      const T = makeT(randomRotation(rng), randomVec(rng, 3, 5));
      expectMatClose(mat4Mul(T, invT(T)), identity(4), 1e-14);
      expectMatClose(mat4Mul(invT(T), T), identity(4), 1e-14);
    }
  });
  it("composition is associative and matches chained point mapping", () => {
    const rng = mulberry32(18);
    const A = makeT(randomRotation(rng), randomVec(rng, 3));
    const B = makeT(randomRotation(rng), randomVec(rng, 3));
    const C = makeT(randomRotation(rng), randomVec(rng, 3));
    expectMatClose(composeT(A, B, C), mat4Mul(mat4Mul(A, B), C), 1e-14);
    expect(composeT()).toEqual(identity(4));
    const p = randomVec(rng, 3);
    expectVecClose(transformPoint(composeT(A, B), p), transformPoint(A, transformPoint(B, p)), 1e-14);
  });
  it("camera-on-robot: world point in camera coordinates (T1.2 L3)", () => {
    const Twb = makeT(rotZ(0.4), [1, 0, 0.5]);
    const Tbt = makeT(rotY(-0.3), [0.2, 0.1, 0.8]);
    const Ttc = makeT(rotX(Math.PI), [0, 0, 0.05]);
    const pw = [1.5, 0.3, 0.2];
    const Twc = composeT(Twb, Tbt, Ttc);
    const pc = transformPoint(invT(Twc), pw);
    expectVecClose(transformPoint(Twc, pc), pw, 1e-14);
  });
  it("DH, modified DH and URDF origin helpers", () => {
    const [a, al, d, th] = [0.3, 0.7, 0.2, -0.4];
    expectMatClose(dhTransform(a, al, d, th), composeT(makeT(rotZ(th)), transl(0, 0, d), transl(a, 0, 0), makeT(rotX(al))), 1e-15);
    expectMatClose(modifiedDhTransform(a, al, d, th), composeT(makeT(rotX(al)), transl(a, 0, 0), makeT(rotZ(th)), transl(0, 0, d)), 1e-15);
    expectMatClose(rotationOf(originToT([1, 2, 3], [0.1, 0.2, 0.3])), matmul(matmul(rotZ(0.3), rotY(0.2)), rotX(0.1)), 1e-15);
    expectMatClose(rotationOf(originToT([1, 2, 3], [0.1, 0.2, 0.3])), eulerZYXToRotmat([0.3, 0.2, 0.1]), 1e-15);
    expect(originToT()).toEqual(identity(4));
  });
});

describe("frame tree", () => {
  const frames = [
    { name: "tool", parent: "link", T: transl(0, 0, 0.1) },
    { name: "base", parent: null, T: transl(1, 0, 0) },
    { name: "link", parent: "base", T: makeT(rotZ(Math.PI / 2), [0, 0, 1]) },
  ];
  it("resolves world transforms regardless of order", () => {
    const W = frameTreeWorldTransforms(frames);
    expectMatClose(W.world, identity(4), 0);
    expectVecClose(translationOf(W.tool), [1, 0, 1.1], 1e-15);
    expectMatClose(relativeTransform(W, "base", "tool"), composeT(frames[2].T, frames[0].T), 1e-15);
  });
  it("rejects unknown parents, cycles and duplicates", () => {
    expect(() => frameTreeWorldTransforms([{ name: "a", parent: "nope", T: identity(4) }])).toThrow(/unknown/);
    expect(() =>
      frameTreeWorldTransforms([
        { name: "a", parent: "b", T: identity(4) },
        { name: "b", parent: "a", T: identity(4) },
      ]),
    ).toThrow(/cycle/);
    expect(() => frameTreeWorldTransforms([frames[1], frames[1]])).toThrow(/duplicate/);
    expect(() => relativeTransform(frameTreeWorldTransforms(frames), "base", "zzz")).toThrow(/unknown/);
  });
});
