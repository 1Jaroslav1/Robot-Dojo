"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ArrowHelper, Group, Mesh } from "three";
import { invalidate } from "@react-three/fiber";
import { useT, type TFunction } from "@/shared/i18n";
import { DEFAULT_CASCADED_GAINS, minimumSnapTrajectory, quadAllocationMatrix, quadHoverThrust, quadRotorPositions, type CascadedGains } from "@robot-dojo/rd-core";
import {
  Arrow,
  ControlGroup,
  DEG,
  LabButton,
  LabShell,
  MatrixView,
  PolyLine,
  Plot,
  RAD,
  Readouts,
  Scene3D,
  Select,
  SeriesBuffer,
  Slider,
  Tex,
  Toggle,
  Trail,
  fmt,
  setArrow,
  useFixedStepLoop,
  useFmt,
  type ReadoutItem, LAB_COLORS } from "@/shared/lab";
import { Every, Live, RunButtons } from "../dynamics-lab/common/live";
import { DroneSim, RACE_GATES, RACE_START, WAYPOINT_SETS, allocateTimes, raceTrajectory, type DroneMode, type Gate } from "./drone-sim";
import { HOVER_SPEED, type ModeProps } from "./state";

const ROTOR_COLOR = [LAB_COLORS.secondary, LAB_COLORS.rotorCcw, LAB_COLORS.secondary, LAB_COLORS.rotorCcw];
const THRUST_SCALE = 0.06; // m per N

function cameraFor(mode: DroneMode): { pos: [number, number, number]; target: [number, number, number]; vis: number } {
  if (mode === "rotors" || mode === "geometric") return { pos: [1.4, -2.0, 2.3], target: [0, 0, 1.5], vis: 1 };
  if (mode === "race") return { pos: [8, -11, 9], target: [0, 0, 1.5], vis: 2.5 };
  return { pos: [5.5, -6.5, 5], target: [1.8, 0.5, 1.4], vis: 2 };
}

function GateFrame({ gate, color }: { gate: Gate; color: string }) {
  const yaw = Math.atan2(gate.n[1], gate.n[0]);
  const s = 1;
  const b = 0.05;
  return (
    <group position={gate.p as [number, number, number]} rotation={[0, 0, yaw]}>
      {[
        [0, 0, s / 2, b, s + b, b],
        [0, 0, -s / 2, b, s + b, b],
        [0, s / 2, 0, b, b, s],
        [0, -s / 2, 0, b, b, s],
      ].map(([x, y, z, sx, sy, sz], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

interface BufSpec {
  buf: SeriesBuffer;
  /** English plot id for CSV export */
  id: string;
  /** message keys: plot title, y axis, series legend (x first) */
  title: string;
  y: string;
  series: string[];
}

const TIME_KEY = "plots.time";
function spec(id: string, names: string[], title: string, y: string, series: string[]): BufSpec {
  return { buf: new SeriesBuffer(names, 4000), id, title: `plots.${title}`, y: `plots.${y}`, series: [TIME_KEY, ...series] };
}

function makeBuffers(mode: DroneMode): BufSpec[] {
  switch (mode) {
    case "rotors":
      return [
        spec("Rotor thrusts", ["time (s)", "f1", "f2", "f3", "f4"], "rotorThrusts", "thrustAxis", ["=f1", "=f2", "=f3", "=f4"]),
        spec("Body rates", ["time (s)", "roll rate p", "pitch rate q", "yaw rate r"], "bodyRates", "rateAxis", ["plots.series.rollRate", "plots.series.pitchRate", "plots.series.yawRate"]),
      ];
    case "cascaded":
      return [
        spec("Position", ["time (s)", "x", "y", "z"], "position", "positionAxis", ["=x", "=y", "=z"]),
        spec("Error and wind", ["time (s)", "position error", "wind speed"], "errorWind", "errorWindAxis", ["plots.series.positionError", "plots.series.windSpeed"]),
      ];
    case "geometric":
      return [
        spec("Attitude error", ["time (s)", "attitude error"], "attitudeError", "angleAxis", ["plots.series.attitudeError"]),
        spec("Position error", ["time (s)", "position error"], "positionError", "errorAxis", ["plots.series.positionError"]),
      ];
    case "min-snap":
      return [
        spec("Speed", ["time (s)", "reference speed", "drone speed"], "speed", "speedAxis", ["plots.series.refSpeed", "plots.series.droneSpeed"]),
        spec("Acceleration", ["time (s)", "|reference acceleration|"], "acceleration", "accelerationAxis", ["plots.series.refAcc"]),
      ];
    default:
      return [
        spec("Tracking error", ["time (s)", "tracking error"], "trackingError", "errorAxis", ["plots.series.trackingError"]),
        spec("Wind", ["time (s)", "wind speed"], "wind", "windAxis", ["plots.series.windSpeed"]),
      ];
  }
}

/** Resolve a message key; "=x" is a literal symbol. */
const tr = (t: TFunction, k: string) => (k.startsWith("=") ? k.slice(1) : t(k));

export function DroneView({ api, common, out }: ModeProps) {
  const { state: s, set } = api;
  const t = useT("drone-lab");
  const fm = useFmt();
  const mode = s.mode as DroneMode;
  const cam = cameraFor(mode);
  const waypoints = WAYPOINT_SETS[mode === "min-snap" ? s.msSet : s.waypointSet] ?? WAYPOINT_SETS.square;
  const trajKey = mode === "min-snap" ? `ms:${s.msSet}:${s.msSpeed}` : mode === "race" ? `race:${s.raceSpeed}` : "";
  const traj = useMemo(() => {
    if (!trajKey) return null;
    const [kind, a, b] = trajKey.split(":");
    if (kind === "race") return raceTrajectory(Number(a));
    const pts = [[0, 0, 1.5], ...(WAYPOINT_SETS[a] ?? WAYPOINT_SETS.zigzag)];
    return minimumSnapTrajectory(pts, allocateTimes(pts, Number(b)));
  }, [trajKey]);
  const sim = useMemo(
    () => new DroneSim({ mode, seed: s.seed, windSpeed: 0, windHeading: 0, waypoints: WAYPOINT_SETS[s.waypointSet] ?? WAYPOINT_SETS.square, trajectory: traj ?? undefined }),
    [mode, s.seed, s.waypointSet, traj],
  );
  const [bufs] = useState(() => makeBuffers(mode));
  const [every] = useState(() => new Every(0.02));
  const [trail] = useState(() => new Trail(1500, LAB_COLORS.primary));
  const drone = useRef<Group>(null);
  const rotorMeshes = useRef<(Mesh | null)[]>([null, null, null, null]);
  const thrustArrows = useRef<(ArrowHelper | null)[]>([null, null, null, null]);
  const windArrow = useRef<ArrowHelper>(null);
  const refMarker = useRef<Mesh>(null);
  const rotorPos = useMemo(() => quadRotorPositions(sim.P), [sim]);

  const gains: CascadedGains = useMemo(
    () => ({ ...DEFAULT_CASCADED_GAINS, posP: s.posP, velXY: { ...DEFAULT_CASCADED_GAINS.velXY, kp: s.velKp, ki: s.velKi }, attP: [s.attP, s.attP, DEFAULT_CASCADED_GAINS.attP[2]], rate: { ...DEFAULT_CASCADED_GAINS.rate, kp: [s.rateKp, s.rateKp, DEFAULT_CASCADED_GAINS.rate.kp[2]] } }),
    [s.posP, s.velKp, s.velKi, s.attP, s.rateKp],
  );
  useEffect(() => sim.setCascadedGains(gains), [sim, gains]);
  useEffect(() => sim.setRotors([s.w1, s.w2, s.w3, s.w4]), [sim, s.w1, s.w2, s.w3, s.w4]);
  useEffect(() => sim.setPin(s.pin), [sim, s.pin]);
  useEffect(() => sim.setWind(mode === "cascaded" || mode === "race" ? s.windSpeed : 0, s.windDir * RAD), [sim, mode, s.windSpeed, s.windDir]);
  useEffect(() => sim.setGeometricGains({ kx: s.kx, kv: s.kv, kR: s.kR, kW: s.kW }), [sim, s.kx, s.kv, s.kR, s.kW]);

  const render3d = useCallback(() => {
    const g = drone.current;
    if (g) {
      g.position.set(sim.x[0], sim.x[1], sim.x[2]);
      g.quaternion.set(sim.x[7], sim.x[8], sim.x[9], sim.x[6]);
    }
    const f = sim.thrusts();
    rotorMeshes.current.forEach((m, i) => m && m.rotation.set(Math.PI / 2, sim.spin[i], 0));
    thrustArrows.current.forEach((a, i) => a && setArrow(a, rotorPos[i], [0, 0, f[i] * THRUST_SCALE]));
    if (windArrow.current) setArrow(windArrow.current, [sim.x[0], sim.x[1], sim.x[2] + 0.6], sim.wind.vec, 0.25);
    const r = sim.reference().p;
    refMarker.current?.position.set(r[0], r[1], r[2]);
    invalidate();
  }, [sim, rotorPos]);

  const publish = useCallback(() => {
    const f = sim.thrusts();
    const o: Record<string, number> = {
      hover_thrust_per_rotor: quadHoverThrust(sim.P),
      hover_speed: HOVER_SPEED,
      total_thrust: f[0] + f[1] + f[2] + f[3],
      thrust_to_weight: (f[0] + f[1] + f[2] + f[3]) / (sim.P.mass * sim.P.g),
      altitude: sim.x[2],
      yaw_rate_deg: sim.x[12] * DEG,
      position_error: sim.positionError(),
      position_error_rms: sim.positionErrorRms(),
      collisions: sim.collisions,
      time: sim.t,
    };
    f.forEach((v, i) => (o[`thrust${i + 1}`] = v));
    const e = sim.euler();
    o.roll_deg = e[0] * DEG;
    o.pitch_deg = e[1] * DEG;
    o.yaw_deg = e[2] * DEG;
    if (mode === "geometric") o.attitude_error_deg = sim.attitudeError() * DEG;
    if (mode === "cascaded" || mode === "race") {
      o.wind_speed = Math.hypot(...sim.wind.vec);
      o.max_wind_speed = sim.maxWind;
    }
    if (mode === "cascaded") o.waypoint_index = sim.wpIndex;
    if (mode === "min-snap" && sim.traj) o.duration = sim.traj.duration;
    if (mode === "race" && sim.gates) {
      o.gates_passed = sim.gates.errors.length;
      sim.gates.errors.forEach((err, i) => (o[`gate_error_${i + 1}`] = err * 100));
      if (sim.gates.errors.length) o.gate_error_max = sim.gates.maxError() * 100;
      if (Number.isFinite(sim.finishTime)) o.finish_time = sim.finishTime;
    }
    out.emitAll(o);
  }, [sim, mode, out]);

  const loop = useFixedStepLoop(
    (dt) => {
      sim.step(dt);
      if (!every.tick(sim.t)) return;
      trail.push(sim.x[0], sim.x[1], sim.x[2]);
      const [a, b] = bufs;
      if (mode === "rotors") {
        const f = sim.thrusts();
        a.buf.push(sim.t, f[0], f[1], f[2], f[3]);
        b.buf.push(sim.t, sim.x[10] * DEG, sim.x[11] * DEG, sim.x[12] * DEG);
      } else if (mode === "cascaded") {
        a.buf.push(sim.t, sim.x[0], sim.x[1], sim.x[2]);
        b.buf.push(sim.t, sim.positionError(), Math.hypot(...sim.wind.vec));
      } else if (mode === "geometric") {
        a.buf.push(sim.t, sim.attitudeError() * DEG);
        b.buf.push(sim.t, sim.positionError());
      } else if (mode === "min-snap") {
        const v = sim.reference().v ?? [0, 0, 0];
        const acc = sim.reference().a ?? [0, 0, 0];
        a.buf.push(sim.t, Math.hypot(v[0], v[1], v[2]), Math.hypot(sim.x[3], sim.x[4], sim.x[5]));
        b.buf.push(sim.t, Math.hypot(acc[0], acc[1], acc[2]));
      } else {
        a.buf.push(sim.t, sim.positionError());
        b.buf.push(sim.t, Math.hypot(...sim.wind.vec));
      }
    },
    {
      dt: 0.001,
      onFrame: () => {
        render3d();
        publish();
      },
    },
  );
  const { resetTime } = loop;

  useEffect(() => {
    for (const b of bufs) b.buf.clear();
    every.reset();
    trail.clear();
    resetTime();
    render3d();
    publish();
  }, [sim, bufs, every, trail, resetTime, render3d, publish]);
  useEffect(() => () => trail.dispose(), [trail]);
  useEffect(() => publish(), [publish, s]);

  const pathPoints = useMemo(() => {
    if (!traj) return null;
    const pts: number[][] = [];
    for (let i = 0; i <= 300; i++) pts.push(traj.evaluate((i / 300) * traj.duration));
    return pts;
  }, [traj]);

  const wpOptions = Object.keys(WAYPOINT_SETS).map((k) => ({ value: k, label: t(`waypointSets.${k}`) }));
  const setRotors = (w: number[]) => api.patch({ w1: w[0], w2: w[1], w3: w[2], w4: w[3] });
  const hs = HOVER_SPEED;
  const yawPreset = (dir: number) => {
    // keep Σω² (thrust) constant, shift between the CCW pair (1, 3) and the CW pair (2, 4)
    const d = 0.08 * dir;
    const up = Math.round(hs * Math.sqrt(1 + d) * 10) / 10;
    const dn = Math.round(hs * Math.sqrt(1 - d) * 10) / 10;
    setRotors([up, dn, up, dn]);
  };

  const controls = (
    <>
      {mode === "rotors" && (
        <>
          <ControlGroup title={t("groups.rotorSpeeds")}>
            {[s.w1, s.w2, s.w3, s.w4].map((w, i) => (
              <Slider key={i} label={t("rotor.label", { name: t(`rotor.names.${i + 1}`) })} ariaLabel={t("rotor.speedAria", { n: i + 1 })} value={w} min={0} max={1000} step={0.5} unit="rad/s" onChange={(v) => set((["w1", "w2", "w3", "w4"] as const)[i], v)} />
            ))}
          </ControlGroup>
          <ControlGroup title={t("groups.presets")}>
            <div className="flex flex-wrap gap-2">
              <LabButton onClick={() => setRotors([hs, hs, hs, hs])} title={t("presets.hoverTitle")}>
                {t("presets.hover")}
              </LabButton>
              <LabButton onClick={() => yawPreset(1)} title={t("presets.ccwTitle")}>
                {t("presets.ccw")}
              </LabButton>
              <LabButton onClick={() => yawPreset(-1)} title={t("presets.cwTitle")}>
                {t("presets.cw")}
              </LabButton>
            </div>
            <Toggle label={t("presets.pin")} checked={s.pin} onChange={(v) => set("pin", v)} hint={t("presets.pinHint")} />
          </ControlGroup>
        </>
      )}
      {mode === "cascaded" && (
        <>
          {(s.controllerGains || common.variant === "playground") && (
            <ControlGroup title={t("groups.loopGains")}>
              <Slider label={t("gains.posP")} value={s.posP} min={0.2} max={5} step={0.1} unit="1/s" onChange={(v) => set("posP", v)} />
              <Slider label={t("gains.velP")} value={s.velKp} min={0.5} max={10} step={0.1} unit="1/s" onChange={(v) => set("velKp", v)} />
              <Slider label={t("gains.velI")} value={s.velKi} min={0} max={5} step={0.1} unit="1/s²" onChange={(v) => set("velKi", v)} />
              <Slider label={t("gains.attP")} value={s.attP} min={1} max={20} step={0.5} unit="1/s" onChange={(v) => set("attP", v)} />
              <Slider label={t("gains.rateP")} value={s.rateKp} min={5} max={60} step={1} unit="1/s" onChange={(v) => set("rateKp", v)} />
            </ControlGroup>
          )}
          <ControlGroup title={t("groups.mission")}>
            <Select label={t("mission.waypoints")} value={s.waypointSet} options={wpOptions} onChange={(v) => set("waypointSet", v)} />
            <LabButton onClick={() => sim.nextWaypoint()} title={t("mission.nextWaypointTitle")}>
              {t("mission.nextWaypoint")}
            </LabButton>
          </ControlGroup>
        </>
      )}
      {(mode === "cascaded" || mode === "race") && (s.wind || common.variant === "playground") && (
        <ControlGroup title={t("groups.wind")}>
          <Slider label={t("wind.speed")} value={s.windSpeed} min={0} max={3} step={0.1} unit="m/s" onChange={(v) => set("windSpeed", v)} />
          <Slider label={t("wind.direction")} value={s.windDir} min={-180} max={180} step={5} unit="deg" onChange={(v) => set("windDir", v)} />
        </ControlGroup>
      )}
      {(mode === "geometric" || mode === "min-snap" || mode === "race") && (
        <ControlGroup title={t("groups.geometricGains")}>
          <Slider label="k_x" value={s.kx} min={0.5} max={20} step={0.1} unit="N/m" onChange={(v) => set("kx", v)} />
          <Slider label="k_v" value={s.kv} min={0.5} max={12} step={0.1} unit="N·s/m" onChange={(v) => set("kv", v)} />
          <Slider label="k_R" value={s.kR} min={0.1} max={5} step={0.05} unit="N·m" onChange={(v) => set("kR", v)} />
          <Slider label="k_Ω" value={s.kW} min={0.01} max={1} step={0.01} unit="N·m·s" onChange={(v) => set("kW", v)} />
        </ControlGroup>
      )}
      {mode === "geometric" && (
        <ControlGroup title={t("groups.flip")}>
          <Slider label={t("flip.angle")} value={s.flipAngle} min={0} max={180} step={1} unit="deg" onChange={(v) => set("flipAngle", v)} />
          <Select label={t("flip.about")} value={s.flipAxis} options={[{ value: "roll", label: t("flip.roll") }, { value: "pitch", label: t("flip.pitch") }]} onChange={(v) => set("flipAxis", v)} />
          <LabButton variant="primary" onClick={() => sim.flip(s.flipAxis === "pitch" ? 1 : 0, s.flipAngle * RAD)} title={t("flip.buttonTitle")}>
            {t("flip.button")}
          </LabButton>
        </ControlGroup>
      )}
      {mode === "min-snap" && (
        <ControlGroup title={t("groups.trajectory")}>
          <Select label={t("mission.waypoints")} value={s.msSet} options={wpOptions} onChange={(v) => set("msSet", v)} />
          <Slider label={t("avgSpeed")} value={s.msSpeed} min={0.3} max={4} step={0.1} unit="m/s" onChange={(v) => set("msSpeed", v)} />
        </ControlGroup>
      )}
      {mode === "race" && (
        <ControlGroup title={t("groups.race")}>
          <Slider label={t("avgSpeed")} value={s.raceSpeed} min={0.5} max={4} step={0.1} unit="m/s" onChange={(v) => set("raceSpeed", v)} />
        </ControlGroup>
      )}
    </>
  );

  const readouts = (
    <Live hz={8}>
      {() => {
        const f = sim.thrusts();
        const T = f[0] + f[1] + f[2] + f[3];
        const e = sim.euler();
        const items: ReadoutItem[] = [{ label: t("readouts.time"), value: sim.t, unit: "s", precision: 1 }];
        if (mode === "rotors") {
          items.push({ label: t("readouts.hoverThrust"), value: quadHoverThrust(sim.P), unit: "N", precision: 3 });
          f.forEach((v, i) => items.push({ label: t("readouts.thrust", { n: i + 1 }), value: v, unit: "N", precision: 3 }));
          items.push({ label: t("readouts.thrustWeight"), value: T / (sim.P.mass * sim.P.g), unit: "×", precision: 3 });
          items.push({ label: t("readouts.yawRate"), value: sim.x[12] * DEG, unit: "deg/s", precision: 1 });
          items.push({ label: t("readouts.altitude"), value: sim.x[2], unit: "m", precision: 2 });
        } else {
          items.push({ label: t("readouts.positionError"), value: sim.positionError(), unit: "m", precision: 3 });
          items.push({ label: t("readouts.rmsError"), value: sim.positionErrorRms(), unit: "m", precision: 3 });
          items.push({ label: t("readouts.speed"), value: Math.hypot(sim.x[3], sim.x[4], sim.x[5]), unit: "m/s", precision: 2 });
        }
        items.push({ label: t("readouts.rollPitch"), value: `${fm(e[0] * DEG, 1)} / ${fm(e[1] * DEG, 1)}`, unit: "deg" });
        if (mode === "geometric") items.push({ label: t("readouts.attitudeError"), value: sim.attitudeError() * DEG, unit: "deg", precision: 1 });
        if (mode === "cascaded") items.push({ label: t("readouts.waypoint"), value: `${sim.wpIndex + 1} / ${sim.waypoints.length}` });
        if (mode === "cascaded" || mode === "race") items.push({ label: t("readouts.wind"), value: Math.hypot(...sim.wind.vec), unit: "m/s", precision: 2 });
        if (mode === "race" && sim.gates) {
          items.push({ label: t("readouts.gatesPassed"), value: `${sim.gates.errors.length} / ${RACE_GATES.length}` });
          items.push({ label: t("readouts.worstGate"), value: sim.gates.errors.length ? sim.gates.maxError() * 100 : "—", unit: sim.gates.errors.length ? "cm" : undefined, precision: 1, tone: sim.gates.errors.length ? (sim.gates.maxError() < 0.15 ? "success" : "danger") : "default" });
          items.push({ label: t("readouts.finishTime"), value: Number.isFinite(sim.finishTime) ? sim.finishTime : "—", unit: Number.isFinite(sim.finishTime) ? "s" : undefined, precision: 2 });
          items.push({ label: t("readouts.collisions"), value: String(sim.collisions), tone: sim.collisions ? "danger" : "success" });
        }
        return <Readouts items={items} />;
      }}
    </Live>
  );

  const math = (
    <Live hz={4}>
      {() => {
        const f = sim.thrusts();
        if (mode === "rotors") {
          const A = quadAllocationMatrix(sim.P);
          const w = A.map((r) => r.reduce((acc, v, j) => acc + v * f[j], 0));
          return (
            <div className="space-y-3">
              <Tex display>{"f_i = k\\,\\Omega_i^2,\\qquad \\begin{bmatrix} T \\\\ \\tau \\end{bmatrix} = A\\, f,\\qquad \\Omega_{hover} = \\sqrt{\\tfrac{m g}{4k}}"}</Tex>
              <div className="flex flex-wrap gap-6">
                <MatrixView M={A} label="A" precision={4} caption={t("math.allocCaption")} />
                <MatrixView M={f} label="f" suffix="\;\mathrm{N}" precision={3} />
                <MatrixView M={w} label="[T;\,\tau]" precision={4} caption={t("math.wrenchCaption")} />
              </div>
              <Tex>{`m g / 4 = ${fmt(quadHoverThrust(sim.P), 4)}\\,\\mathrm{N},\\quad \\Omega_{hover} = ${fmt(HOVER_SPEED, 1)}\\,\\mathrm{rad/s}`}</Tex>
            </div>
          );
        }
        if (mode === "cascaded") {
          const L = sim.cascaded.last;
          return (
            <div className="space-y-3">
              <Tex display>{"v_{sp} = K_p^{pos}(p_d - p),\\; a_{sp} = \\mathrm{PID}(v_{sp} - v),\\; F = m(a_{sp} + g e_z) \\to R_d,\\; \\omega_{sp} = -K_R\\, e_R,\\; \\tau = I\\,\\mathrm{PID}(\\omega_{sp} - \\omega) + \\omega \\times I\\omega"}</Tex>
              <div className="flex flex-wrap gap-6">
                <MatrixView M={L.accSp} label="a_{sp}" suffix="\;\mathrm{m/s^2}" />
                <MatrixView M={L.rateSp} label="\omega_{sp}" suffix="\;\mathrm{rad/s}" />
                <MatrixView M={L.Rd} label="R_d" />
                <MatrixView M={sim.R()} label="R" />
              </div>
            </div>
          );
        }
        if (mode === "race" && sim.gates) {
          return (
            <div className="space-y-3">
              <Tex display>{"\\min \\sum_j \\int_0^{T_j} \\|p^{(4)}(t)\\|^2 dt \\;\\text{ " + t("math.through") + " } p_0, g_1, \\dots, g_6, p_{end};\\quad e_{gate} = \\min_t \\|p(t) - g_i\\|"}</Tex>
              <MatrixView M={sim.gates.errors.map((v) => v * 100)} label="e_{gate}" suffix="\;\mathrm{cm}" precision={1} caption={t("math.gateCaption")} />
            </div>
          );
        }
        const eR = sim.attitudeErrorVector();
        return (
          <div className="space-y-3">
            <Tex display>{"F_d = -k_x e_x - k_v e_v + m g e_z + m\\ddot x_d,\\quad f = F_d\\cdot R e_z,\\quad M = -k_R e_R - k_\\Omega e_\\Omega + \\Omega\\times J\\Omega"}</Tex>
            <div className="flex flex-wrap gap-6">
              <MatrixView M={sim.R()} label="R" />
              <MatrixView M={eR} label="e_R" precision={4} />
              <MatrixView M={f} label="f" suffix="\;\mathrm{N}" />
            </div>
            {mode === "min-snap" && sim.traj && <Tex>{`\\text{${t("math.segments")} } T_j = ${sim.traj.times.map((x) => fmt(x, 2)).join(", ")}\\,\\mathrm{s},\\quad T = ${fmt(sim.traj.duration, 2)}\\,\\mathrm{s}`}</Tex>}
          </div>
        );
      }}
    </Live>
  );

  const v = cam.vis;
  return (
    <LabShell
      {...common}
      description={t(`descriptions.${mode}`)}
      actions={<RunButtons loop={loop} />}
      controls={controls}
      viewport={
        <Scene3D
          view="3d"
          height={380}
          cameraPosition={cam.pos}
          target={cam.target}
          gridSection={1}
          gridCell={mode === "rotors" || mode === "geometric" ? 0.1 : 0.5}
          ariaLabel={t("sceneAria", { mode: t(`modes.${mode}`) })}
        >
          <group ref={drone}>
            <group scale={[v, v, v]}>
              <mesh>
                <boxGeometry args={[0.12, 0.12, 0.04]} />
                <meshStandardMaterial color={LAB_COLORS.structure} />
              </mesh>
              <mesh position={[0.09, 0, 0.015]}>
                <boxGeometry args={[0.04, 0.02, 0.02]} />
                <meshStandardMaterial color={LAB_COLORS.alert} />
              </mesh>
              {rotorPos.map((p, i) => (
                <group key={i}>
                  <mesh position={[p[0] / 2, p[1] / 2, 0]} rotation={[0, 0, Math.atan2(p[1], p[0])]}>
                    <boxGeometry args={[0.2, 0.015, 0.01]} />
                    <meshStandardMaterial color={LAB_COLORS.neutral} />
                  </mesh>
                  <mesh
                    ref={(m) => {
                      rotorMeshes.current[i] = m;
                    }}
                    position={[p[0], p[1], 0.02]}
                    rotation={[Math.PI / 2, 0, 0]}
                  >
                    <cylinderGeometry args={[0.07, 0.07, 0.006, 24, 1, false, 0, 5.6]} />
                    <meshStandardMaterial color={ROTOR_COLOR[i]} transparent opacity={0.75} />
                  </mesh>
                  <Arrow
                    ref={(a: ArrowHelper | null) => {
                      thrustArrows.current[i] = a;
                    }}
                    origin={p}
                    vector={[0, 0, 0.15]}
                    color={LAB_COLORS.thrust}
                  />
                </group>
              ))}
            </group>
          </group>
          <primitive object={trail.object} />
          {mode !== "rotors" && (
            <mesh ref={refMarker}>
              <sphereGeometry args={[0.05, 16, 12]} />
              <meshStandardMaterial color={LAB_COLORS.positive} />
            </mesh>
          )}
          {mode === "cascaded" &&
            waypoints.map((w, i) => (
              <mesh key={i} position={w as [number, number, number]}>
                <sphereGeometry args={[0.08, 16, 12]} />
                <meshStandardMaterial color={LAB_COLORS.accent} transparent opacity={0.6} />
              </mesh>
            ))}
          {pathPoints && <PolyLine points={pathPoints} color={LAB_COLORS.positive} dashed opacity={0.8} />}
          {mode === "race" && RACE_GATES.map((g, i) => <GateFrame key={i} gate={g} color={i % 2 ? LAB_COLORS.alternate : LAB_COLORS.thrust} />)}
          {mode === "race" && (
            <mesh position={RACE_START as [number, number, number]}>
              <sphereGeometry args={[0.08, 16, 12]} />
              <meshStandardMaterial color={LAB_COLORS.structure} />
            </mesh>
          )}
          {(mode === "cascaded" || mode === "race") && <Arrow ref={windArrow} origin={[0, 0, 2]} vector={[0, 0, 0]} color={LAB_COLORS.alternate} />}
        </Scene3D>
      }
      readouts={readouts}
      plots={
        <>
          {bufs.map((b, i) => (
            <Plot key={b.id} buffer={b.buf} title={t(b.title)} csvLabel={b.id} labels={b.series.map((k) => tr(t, k))} xLabel={t(TIME_KEY)} yLabel={t(b.y)} height={i ? 150 : undefined} />
          ))}
        </>
      }
      math={math}
    />
  );
}
