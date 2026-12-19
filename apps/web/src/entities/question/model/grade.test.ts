import { describe, it, expect } from "vitest";
import type { Question } from "@/shared/content/types";
import { gradeResponse, answerText, parseResponse } from "./grade";

const base = { prompt: "p", status: "ready" as const, difficulty: null };
const quat: Question = { ...base, id: "rd.m1.t1-1.q1", type: "numeric", answer: [0.70710678, 0, 0, 0.70710678], tolerance: 1e-3, answer_labels: ["w", "x", "y", "z"], alternatives: [[-0.70710678, 0, 0, -0.70710678]] };
const det: Question = { ...base, id: "rd.m1.t1-1.q2", type: "numeric", answer: 1, tolerance: 0, alternatives: [] };

describe("numeric", () => {
  it("accepts values within tolerance, including expressions", () => {
    expect(gradeResponse(quat, { type: "numeric", values: ["0.7071", "0", "0", "0.7071"] }).correct).toBe(true);
    expect(gradeResponse(quat, { type: "numeric", values: ["sqrt(2)/2", "0", "0", "√2/2"] }).correct).toBe(true);
    expect(gradeResponse(quat, { type: "numeric", values: ["0.70", "0", "0", "0.7071"] }).correct).toBe(false);
  });
  it("accepts alternatives (q and -q)", () => {
    expect(gradeResponse(quat, { type: "numeric", values: ["-0.7071", "0", "0", "-0.7071"] }).correct).toBe(true);
    expect(gradeResponse(quat, { type: "numeric", values: ["-0.7071", "0", "0", "0.7071"] }).correct).toBe(false);
  });
  it("tolerance 0 still accepts exact values written differently", () => {
    expect(gradeResponse(det, { type: "numeric", values: ["1.0"] }).correct).toBe(true);
    expect(gradeResponse(det, { type: "numeric", values: ["+1"] }).correct).toBe(true);
    expect(gradeResponse(det, { type: "numeric", values: ["-1"] }).correct).toBe(false);
  });
  it("rejects empty or invalid input with feedback", () => {
    const r = gradeResponse(quat, { type: "numeric", values: ["", "0", "0", "x"] });
    expect(r.correct).toBe(false);
    expect(r.feedback).toBeTruthy();
  });
  it("formats the answer with labels and alternatives", () => {
    expect(answerText(quat)).toContain("(w, x, y, z) = (0.707107, 0, 0, 0.707107)");
    expect(answerText(quat)).toContain("also accepted");
  });
});

describe("mcq / truefalse / slider-target / code", () => {
  const mcq: Question = { ...base, id: "a.b.q", type: "mcq", options: ["a", "b", "c"], answer: [0, 2] };
  it("mcq needs exactly the correct set", () => {
    expect(gradeResponse(mcq, { type: "mcq", selected: [2, 0] }).correct).toBe(true);
    expect(gradeResponse(mcq, { type: "mcq", selected: [0] }).correct).toBe(false);
    expect(gradeResponse(mcq, { type: "mcq", selected: [0, 1, 2] }).correct).toBe(false);
  });
  it("truefalse", () => {
    const tf: Question = { ...base, id: "a.b.q", type: "truefalse", answer: false };
    expect(gradeResponse(tf, { type: "truefalse", value: false }).correct).toBe(true);
    expect(gradeResponse(tf, { type: "truefalse", value: true }).correct).toBe(false);
    expect(gradeResponse(tf, { type: "truefalse", value: null }).correct).toBe(false);
  });
  it("slider-target reads the lab output", () => {
    const st: Question = { ...base, id: "a.b.q", type: "slider-target", widget: "arm-lab", widget_params: {}, target: { output: "manipulability", value: 0, tolerance: 0.01 } };
    expect(gradeResponse(st, { type: "slider-target", value: 0.005 }).correct).toBe(true);
    expect(gradeResponse(st, { type: "slider-target", value: 0.5 }).correct).toBe(false);
    expect(gradeResponse(st, { type: "slider-target", value: null }).correct).toBe(false);
  });
  it("code questions use the grader verdict", () => {
    const c: Question = { ...base, id: "a.b.q", type: "code", starter: "", tests: "" };
    expect(gradeResponse(c, { type: "code", passed: true }).correct).toBe(true);
  });
  it("null answers are never correct", () => {
    const n: Question = { ...base, id: "a.b.q", type: "numeric", answer: null, tolerance: 0, alternatives: [] };
    expect(gradeResponse(n, { type: "numeric", values: ["1"] }).correct).toBe(false);
  });
});

describe("parseResponse", () => {
  const mcq: Question = { ...base, id: "a.b.q", type: "mcq", options: ["a", "b", "c"], answer: [0] };
  const tf: Question = { ...base, id: "a.b.q", type: "truefalse", answer: true };
  const st: Question = { ...base, id: "a.b.q", type: "slider-target", widget: "arm-lab", widget_params: {}, target: { output: "m", value: 0, tolerance: 0.01 } };
  it("reads back a response of the question's type", () => {
    expect(parseResponse(det, { type: "numeric", values: ["1"] })).toEqual({ type: "numeric", values: ["1"] });
    expect(parseResponse(mcq, { type: "mcq", selected: [0, 2] })).toEqual({ type: "mcq", selected: [0, 2] });
    expect(parseResponse(tf, { type: "truefalse", value: null })).toEqual({ type: "truefalse", value: null });
    expect(parseResponse(st, { type: "slider-target", value: 0.5 })).toEqual({ type: "slider-target", value: 0.5 });
  });
  it("rejects missing, malformed or mismatched data", () => {
    expect(parseResponse(det, undefined)).toBeNull();
    expect(parseResponse(det, "1")).toBeNull();
    expect(parseResponse(det, { type: "mcq", selected: [0] })).toBeNull();
    expect(parseResponse(det, { type: "numeric", values: [1] })).toBeNull();
    expect(parseResponse(mcq, { type: "mcq", selected: [3] })).toBeNull();
    expect(parseResponse(tf, { type: "truefalse", value: "yes" })).toBeNull();
    expect(parseResponse(st, { type: "slider-target", value: Number.NaN })).toBeNull();
  });
});
