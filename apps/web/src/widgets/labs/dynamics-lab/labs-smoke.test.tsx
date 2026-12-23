import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import DynamicsLab from "./index";
import ControlLab from "../control-lab/index";
import LeggedLab from "../legged-lab/index";
import DroneLab from "../drone-lab/index";
import VectorLab from "../vector-lab/index";
import MatrixLab from "../matrix-lab/index";
import dyn from "./meta";
import ctl from "../control-lab/meta";
import leg from "../legged-lab/meta";
import dro from "../drone-lab/meta";
import vec from "../vector-lab/meta";
import mat from "../matrix-lab/meta";
import MathLab from "../math-lab/index";
import mathMeta from "../math-lab/meta";

const labs = [
  { name: "dynamics", C: DynamicsLab, meta: dyn },
  { name: "control", C: ControlLab, meta: ctl },
  { name: "legged", C: LeggedLab, meta: leg },
  { name: "drone", C: DroneLab, meta: dro },
  { name: "vector", C: VectorLab, meta: vec },
  { name: "matrix", C: MatrixLab, meta: mat },
  { name: "math", C: MathLab, meta: mathMeta },
];

describe("labs render every mode (server render smoke test)", () => {
  for (const { name, C, meta } of labs)
    for (const mode of meta.modes)
      for (const variant of ["lesson", "playground"] as const)
        it(`${name} ${mode} ${variant}`, () => {
          const html = renderToString(<C params={{ mode }} variant={variant} />);
          expect(html).toContain(meta.title);
        });
});

/** Every widget preset used by lessons and projects (content/robot-dynamics m3–m6), mapped to a mode. */
const PRESETS: { C: typeof DynamicsLab; params: Record<string, unknown>; mode: string }[] = [
  { C: DynamicsLab, params: { mode: "free-body", body: "t-handle" }, mode: "free-body" },
  { C: DynamicsLab, params: { mode: "double-pendulum", editMassesAndLengths: true, showMassMatrix: true, energyPlot: true }, mode: "double-pendulum" },
  { C: DynamicsLab, params: { mode: "arm", showMassMatrix: true }, mode: "arm" },
  { C: DynamicsLab, params: { mode: "arm", robot: "3dof", payload: true, integrator: "semi-implicit-euler" }, mode: "arm" },
  { C: DynamicsLab, params: { mode: "integrator-compare", system: "double-pendulum", integrators: ["explicit-euler", "semi-implicit-euler", "rk4"], dtSlider: true, energyPlot: true }, mode: "integrators" },
  { C: ControlLab, params: { mode: "joint-pd", robot: "2R", controller: "pd", gravityCompensationToggle: true, stepResponsePlot: true }, mode: "pd" },
  { C: ControlLab, params: { mode: "computed-torque", controller: "ctc", payloadChange: true }, mode: "computed-torque" },
  { C: ControlLab, params: { mode: "operational-space", controller: "osc", nullSpacePostureToggle: true }, mode: "osc" },
  { C: ControlLab, params: { mode: "impedance", controller: "impedance", wall: true, forcePlot: true }, mode: "impedance" },
  { C: ControlLab, params: { mode: "wiping", robot: "7dof", controller: "osc", hybridForce: true, tiltedTable: true }, mode: "hybrid" },
  { C: LeggedLab, params: { mode: "trot", robot: "planar-quadruped", slope: true, push: true }, mode: "trot" },
  { C: LeggedLab, params: { mode: "contacts", robot: "planar-quadruped" }, mode: "contacts" },
  { C: LeggedLab, params: { mode: "floating-base-dynamics", robot: "planar-biped" }, mode: "falling" },
  { C: LeggedLab, params: { mode: "static-balance", robot: "planar-quadruped", slope: true, comDrag: true, frictionSlider: true }, mode: "static-balance" },
  { C: LeggedLab, params: { mode: "trot", robot: "planar-quadruped" }, mode: "trot" },
  { C: DroneLab, params: { mode: "waypoints", gates: 6, wind: true }, mode: "race" },
  { C: DroneLab, params: { mode: "rotor-sliders", rotors: 4 }, mode: "rotors" },
  { C: DroneLab, params: { mode: "waypoints", controllerGains: true, wind: true }, mode: "cascaded" },
  // lesson figures (<Lab id="vector-lab" mode="…" /> in m0 T0.1)
  { C: VectorLab, params: { mode: "dot" }, mode: "dot" },
  { C: VectorLab, params: { mode: "cross" }, mode: "cross" },
  { C: VectorLab, params: { mode: "skew" }, mode: "skew" },
  { C: VectorLab, params: { mode: "velocity" }, mode: "velocity" },
  { C: VectorLab, params: { mode: "moment" }, mode: "torque" },
  // lesson figures (<Lab id="matrix-lab" mode="…" /> in m0 T0.2)
  { C: MatrixLab, params: { mode: "product" }, mode: "product" },
  { C: MatrixLab, params: { mode: "determinant" }, mode: "determinant" },
  { C: MatrixLab, params: { mode: "inverse" }, mode: "inverse" },
  { C: MatrixLab, params: { mode: "conditioning" }, mode: "inverse" },
  { C: MathLab, params: { mode: "system" }, mode: "system" },
  { C: MathLab, params: { mode: "lstsq" }, mode: "lstsq" },
  { C: MathLab, params: { mode: "eigen" }, mode: "eigen" },
  { C: MathLab, params: { mode: "gradient" }, mode: "gradient" },
  { C: MathLab, params: { mode: "jacobian" }, mode: "jacobian" },
  { C: MathLab, params: { mode: "integrators" }, mode: "integrators" },
  { C: MathLab, params: { mode: "inertia" }, mode: "inertia" },
  { C: MathLab, params: { mode: "broadcast" }, mode: "broadcast" },
];

describe("content presets map to a supported mode", () => {
  PRESETS.forEach(({ C, params, mode }, i) =>
    it(`${i}: ${String(params.mode)} → ${mode}`, () => {
      const html = renderToString(<C params={params} variant="lesson" />);
      expect(html).toContain(`data-mode="${mode}"`);
    }),
  );
});
