import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Grader } from "./grader";
import { buildWorkerSource } from "./worker-source";
import { RUNNER_SOURCE } from "./runner-source.generated";

type Mode = "ok" | "hang" | "load-fail";
let mode: Mode = "ok";
let created = 0;
let terminated = 0;

class FakeWorker {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  constructor() {
    created++;
    setTimeout(() => {
      if (mode === "load-fail") this.onmessage?.({ data: { type: "load-error", error: "no network" } });
      else this.onmessage?.({ data: { type: "ready" } });
    }, 5);
  }
  postMessage(m: { id: number; learner: string[] }) {
    if (mode === "hang") return;
    setTimeout(() => {
      const ok = m.learner[0].includes("good");
      this.onmessage?.({
        data: { type: "result", id: m.id, result: { ok, results: [{ name: "test_x", status: ok ? "pass" : "fail", message: "" }], viz: { y: [1, 2] }, stdout: "", load_error: null } },
      });
    }, 5);
  }
  terminate() {
    terminated++;
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  created = 0;
  terminated = 0;
  mode = "ok";
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => undefined }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("worker source", () => {
  it("embeds runner.py and is valid JavaScript", () => {
    expect(RUNNER_SOURCE).toContain("def run(learner_sources, test_sources)");
    const src = buildWorkerSource("https://cdn/x/", ["numpy"], RUNNER_SOURCE);
    // module source: dynamic import is valid inside an async function body
    expect(() => new Function(src)).not.toThrow();
    expect(src).toContain('await import(INDEX_URL + "pyodide.mjs")');
  });
});

describe("Grader", () => {
  it("loads once and returns per-test results", async () => {
    const g = new Grader();
    const p1 = g.run("good", "tests");
    await vi.advanceTimersByTimeAsync(20);
    const r1 = await p1;
    expect(r1.ok).toBe(true);
    expect(r1.viz.y).toEqual([1, 2]);
    const p2 = g.run("bad", "tests");
    await vi.advanceTimersByTimeAsync(20);
    expect((await p2).ok).toBe(false);
    expect(created).toBe(1);
    expect(g.getStatus()).toBe("ready");
  });

  it("terminates and respawns the worker after the time limit", async () => {
    mode = "hang";
    const g = new Grader({ timeoutMs: 10_000 });
    const p = g.run("while True: pass", "");
    await vi.advanceTimersByTimeAsync(10_100);
    const r = await p;
    expect(r.timedOut).toBe(true);
    expect(r.ok).toBe(false);
    expect(terminated).toBe(1);
    expect(created).toBe(2);
  });

  it("reports a load failure without throwing", async () => {
    mode = "load-fail";
    const g = new Grader();
    const p = g.run("good", "");
    await vi.advanceTimersByTimeAsync(20);
    const r = await p;
    expect(r.ok).toBe(false);
    expect(r.infraError).toMatch(/no network/);
    expect(g.getStatus()).toBe("error");
  });
});
