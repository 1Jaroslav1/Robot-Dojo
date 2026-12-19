# Shared lab kit (`@/shared/lab`)

Everything a lab needs besides its own physics: layout, state/URL sharing, controls, plots, a fixed-step loop and 3D helpers. The contract with the web shell is in `contract.ts` (`LabProps`, `LabDefinition`). Labs live in `src/widgets/labs/<id>/` and are registered in `src/widgets/labs/index.ts` with `load: () => import("./<id>")` (client only, never rendered on the server).

Math always comes from `@robot-dojo/rd-core` (import `@robot-dojo/rd-core/src/kin` or `.../src/dyn`; the package root exports nothing). Do not re-derive it in a lab.

## Lab skeleton

```tsx
"use client";
export default function MyLab({ params, variant, onOutput }: LabProps) {
  const lab = useLabState(DEFAULTS, mapParams(params), { id: "my-lab", variant, scope: String(params.mode ?? ""), validate });
  const out = useLabOutputs(onOutput);            // out.emit("energy_drift", v) / out.emitAll({...})
  const shell: LabShellCommon = { labId: "my-lab", title: "My Lab", variant, modes: MODES, mode: lab.state.mode,
    onModeChange: (m) => lab.patch({ mode: m }), onReset: lab.reset, getShareUrl: lab.shareUrl,
    seed: lab.state.seed, onSeedChange: (seed) => lab.patch({ seed }) };
  return <LabShell {...shell} controls={…} viewport={<Scene3D ariaLabel="…">…</Scene3D>} readouts={<Readouts items={…} />} plots={<Plot buffer={buf} xLabel="time (s)" yLabel="E (J)" />} math={<MatrixView M={M} label="M(q)" />} />;
}
```

Frame Lab and Arm Lab use one component per mode, each rendering its own `LabShell` with the shared `shell` props; mode components are keyed so sims restart when the robot changes. Copy that pattern.

## API

### State and sharing
- `useLabState(defaults, params, { id, variant, scope?, validate?, debounceMs? })` → `{ state, set(k, v), patch(partial | fn), reset(), shareUrl(), base }`.
  Layers: `defaults` ← content `params` ← URL (`?lab=<base64url JSON>` or `#lab=…`). Only keys in `defaults` are read, each coerced to the default's type (arrays by their first element, nested objects per key); bad values are dropped. URL payload is `{k: "<id>:<scope>", s: diff}`, so a link only applies to the lab and content mode it was made in. The playground variant writes the URL back (debounced `history.replaceState`); lessons never touch it. `validate` runs after every merge/update (clamp, fix array lengths, map aliases).
- Pure helpers (`url-state.ts`): `mergeState`, `coerceLike`, `diffState`, `encodeLabState`, `decodeLabState`, `readLabParam`, `stateFromUrl`, `withLabParam`.

### Outputs
- `useLabOutputs(onOutput)` → `OutputEmitter` with `emit(name, value)` / `emitAll(record)`: deduplicated, ≤ 10 Hz per lab, trailing value always delivered, non-finite values skipped. Safe from sim loops. `onOutput` identity may change every render.

### Loop and performance
- `useFixedStepLoop(step, { dt = 0.001, maxSubsteps = 250, autoStart = true, timeScale, onFrame })` (also `useFixedStepLoop(step, dt, maxSubsteps)`) → `{ running, pause, resume, toggle, resetTime, stepOnce, stepper }`. `step(dt, t)` runs at the fixed physics rate; `onFrame({ t, alpha, steps })` once per animation frame. Neither causes a React render: keep sim state in refs, update three objects in `onFrame`, call `invalidate()` (from `@react-three/fiber`) because scenes render on demand.
- `useSampled(() => snapshot, hz = 8)` copies values out of sim refs into React state at `hz` (lint-safe way to show readouts / math from refs). `useThrottledRender(hz, active)` just re-renders at `hz`.
- `FixedStepper` is the pure accumulator behind it.

### Layout and controls
- `LabShell` props: `labId, title, variant, modes?, mode?, onModeChange?, showModeTabs?, onReset, getShareUrl?, seed?, onSeedChange?, chrome?: "full" | "none"` plus slots `controls, viewport, readouts, plots, math, actions, description, mathOpen?`. Playground = two columns with mode tabs (arrow keys move between tabs); lesson = stacked, tabs hidden unless `showModeTabs`. Toolbar: Reset, Share (copies `getShareUrl()`, falls back to a text box), Seed, Export CSV (all registered CSV sources). `chrome="none"` renders only viewport + readouts (landing hero).
- `useCsvSource(label | null, () => CsvColumn[])` registers extra data for Export CSV (plots do this themselves). `useLabShell()` reads the shell context.
- `Slider { label, value, min, max, step, unit, onChange, precision?, hint?, ariaLabel? }` (range + number box + unit), `Select { label, value, options, onChange }`, `Toggle { label, checked, onChange, hint? }`, `NumberField`, `LabButton { pressed? }`, `Readouts { items: {label, value, unit?, precision?, tone?}[] }`, `ControlGroup { title }`, `Callout { tone }`.
- `MatrixView { M, label (LaTeX), precision = 3, suffix?, caption? }` and `Tex { children, display? }` (KaTeX, HTML + MathML). In JSX string attributes write single backslashes: `label="C^{\top}C"`.
- `Plot { buffer, xLabel, yLabel, title?, height?, yRange?, yLog?, colors?, dashed?, exportCsv? }` — uPlot bound to a `SeriesBuffer`; axis labels must carry units. Redraws at most once per frame; rebuilds on light/dark change.
- `SeriesBuffer(names, capacity)` — names[0] is x. `push(x, ...ys)` allocation-free ring buffer, `set(columns)` for static curves, `views()`, `columns()`, `clear()`.
- `Heatmap { values, nx, ny, xRange, yRange, xLabel, yLabel, valueLabel, marker?, onPick?, keyStep? }` — canvas heatmap (viridis) with colour bar; click/drag/arrow keys pick.
- `toCsv(columns)`, `rowsToCsv(header, rows)`; `fmt`, `fmtPlain`, `matrixToLatex`, `matrixToText`, `DEG`, `RAD`; `viridis(t)`.
- `useLabTheme()` (CSS variables, follows the `dark` class), `AXIS_COLORS`, `SERIES_COLORS`.

### 3D (`three/`)
- `Scene3D { ariaLabel, view: "3d" | "2d", height, cameraPosition, target, extent (2D half-size), grid, gridCell, gridSection, axes, controls, zoom, frameloop = "demand" }` — z-up camera, orbit controls (`makeDefault`, so `TransformControls` disables them while dragging), grid in the x–y plane, world triad. `"2d"` is an orthographic top view for planar robots. Wheel zoom is off in lessons (`zoom={variant === "playground"}`) so the page scrolls.
- `FrameAxes { T? | C? + position?, size, lineWidth, opacity, label?, axisLabels?, ref? }` — RGB triad; C may be non-orthonormal (shows drift). With `ref`, set `group.matrix` yourself (matrixAutoUpdate is off).
- `Arrow { origin, vector, color, scale?, ref? }` (ArrowHelper) and `setArrow(helper, origin, vector, scale)` for imperative updates.
- `Trail(capacity, color, { dashed?, opacity? })` — `push(x, y, z)`, `set(points)`, add with `<primitive object={trail.object} />`. `PolyLine { points, color, dashed? }`, `PointCloud { points, color, size? }`.
- `Label3D { position, text, color? }` — DOM label anchored to a 3D point (use instead of drei `<Html>`, which logs React-root unmount errors under React 19).
- `usePlaneDrag({ onDrag(p), onStart?, onEnd?, normal = z, constant = 0 })` — spread on a mesh to drag it in a plane; disables orbit controls while dragging.
- `toMatrix4(T)`, `poseMatrix(C, p)`, `toQuaternion(C)`, `rows3(flat9)`, `flat3(C)`.

## Conventions
- SI and radians in state; degrees only in slider labels/readouts (`unit="deg"`). Every slider and plot axis has a unit.
- Seed → `mulberry32` from rd-core for anything random (workspace samples, IK restarts, random orientations).
- Accessibility: every control is labelled; canvases get an `ariaLabel` describing what is drawn; all canvas interactions also exist as sliders/keys.

## Outputs published by the labs (for slider-target questions and widget criteria)

**Frame Lab**
- representations (`euler-zyx`, `euler-xyz`, `angle-axis`, `rotation-vector`, `quaternion`, `rotmat`): `det_c`, `orth_error`, `quat_w`, `quat_x`, `quat_y`, `quat_z`, `yaw_deg`, `pitch_deg`, `roll_deg` (ZYX), `angle_deg`
- `slerp`: `t`, `slerp_path_deg`, `euler_path_deg`
- `frame-tree`: `p_a_x`, `p_a_y`, `p_a_z` (point of B expressed in A, m), `t_ab_x`, `t_ab_y`, `t_ab_z`
- `angular-velocity`: `t_s`, `det_c` and `orth_error` (explicit Euler on C), `det_c_ortho`, `quat_norm`, `angle_error_quat_deg`

**Arm Lab**
- `fk`: `ee_x`, `ee_y`, `ee_z` (m), `ee_yaw_deg`, `ee_pitch_deg`, `ee_roll_deg`, `ee_phi_deg` (planar), `q1_deg` … `qn_deg`
- `jacobian`: `ee_x/y/z`, `ee_vx`, `ee_vy`, `ee_vz`, `ee_speed` (m/s), `ee_wz`, `det_j` (2R, 3R, UR5), `manipulability`, `sigma_min`
- `manipulability`: `manipulability`, `sigma_min`, `sigma_max`, `condition`, `det_j`, `ee_x/y/z`
- `ik-dls`: `s`, `max_qdot` (pinv), `max_qdot_dls`, `peak_qdot`, `tracking_error_mm` (DLS), `tracking_error_pinv_mm`, `sigma_min`, `lambda`
- `redundancy`: `ik_error_mm`, `elbow_error_mm`, `posture_error_deg`, `elbow_z`, `manipulability`, `self_motion`, `ee_x/y/z`
- `trajectory`: `tracking_error_mm`, `rms_error_mm`, `max_error_mm` (after the first lap), `max_qdot`, `ee_x/y/z`
- hero (`params.hero: true`): `ee_x`, `ee_y`

**Vector Lab**
- `dot`: `dot`, `angle_deg`, `proj_len`, `norm_a`, `norm_b`
- `cross`: `cross_x`, `cross_y`, `cross_z`, `area`, `angle_deg`
- `skew`: `cross_x`, `cross_y`, `cross_z`, `area`
- `velocity`: `v_x`, `v_y`, `v_z`, `speed` (m/s), `radius` (m, distance from the axis)
- `torque`: `tau_x`, `tau_y`, `tau_z`, `torque` (N·m)
- `jacobian`: `j_x`, `j_y`, `j_z`, `column_norm` (m/rad)

Accepted content aliases: Vector Lab `projection`, `cross-product`, `skew-symmetric`, `omega-cross-r`, `moment`, `jacobian-column` (see `vector-lab/meta.ts`); Frame Lab `representations` (first allowed of `params.representations`), `frames`, `omega`, …; Arm Lab `forward-kinematics`, `inverse-differential`, `trajectory-tracking`, `ik`, … and robots `2R`, `3R`, `ur5-like`/`6dof`, `7dof`/`panda`. See `frame-lab/model.ts` and `arm-lab/model.ts`.
