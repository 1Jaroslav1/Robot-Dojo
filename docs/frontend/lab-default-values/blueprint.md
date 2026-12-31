# Frontend blueprint: lab-default-values

Written: 2026-12-28
Revised: none
Request: Two lab defaults equal graded assessment data. Change the Frame Lab default orientation from ZYX (30, 20, 10) deg, graded in the M1 module test task A, to (25, 35, -15) deg. Change the Arm Lab 2R default from q = (0, 90 deg), graded in T1.4 task L1, to (0.4, 1.3) rad, including the `planar2R` preset in rd-core. Update what depends on the old values. No new features. Nothing under `content/` changes.
Design: none
New dependencies: none

## Parts

| Part | Kind | Wave |
|---|---|---|
| shared | shared | 0 |
| frame-lab | screen | 1 |
| arm-lab | screen | 1 |

## Part: shared

### Entities and store changes

| Slice or store | Change | Why shared |
|---|---|---|
| none | | |

### Shared UI and lab kit

| Path | Export | Used by parts |
|---|---|---|
| none | | |

### Messages

| Namespace | Keys | New namespace? |
|---|---|---|
| none | | |

### Files

| Path | Kind | Export | Why |
|---|---|---|---|
| none | | | |

### Tests

| File | Covers |
|---|---|
| none | |

## Part: frame-lab

Route: none
Params: none
Lab: frame-lab, the representation modes (`euler-zyx` is the default mode)
Figma node: none

### Files

| Path | Kind | Export | Why |
|---|---|---|---|
| apps/web/src/widgets/labs/frame-lab/model.ts | plain TS | none, slice-internal | Row 5, a lab. Change only `CHI0` to `[25, 35, -15]` (yaw, pitch, roll in deg). `C`, `zyx` and `M` in `FRAME_DEFAULTS` derive from it |
| apps/web/src/widgets/labs/frame-lab/model.test.ts | plain TS | none | Unit test next to the model. Add one test, change no existing one |

### Content

| Data | Loader or source |
|---|---|
| none | |

### Messages

| Namespace | Keys (en and pl) |
|---|---|
| none | |

### Progress

| Reads | Writes |
|---|---|
| none | none |

### States

| State | What the learner sees |
|---|---|
| before hydration | No change |
| empty | The playground lab opens at yaw 25°, pitch 35°, roll -15° |
| error | No change |
| locked or coming soon | No change |

### Tests

| File | Covers |
|---|---|
| apps/web/src/widgets/labs/frame-lab/model.test.ts | `FRAME_DEFAULTS.zyx` equals `[25, 35, -15]`. `repsFromC(rows3(FRAME_DEFAULTS.C)).zyx` gives the same angles within 1e-9. `M` equals `C` |

### Manual test

1. Open `/en/playground/frame-lab/`. Expected: yaw 25°, pitch 35°, roll -15°, and the ZYX readout shows the same angles.
2. Move the yaw slider, then press the lab's reset. Expected: the angles return to 25°, 35°, -15°.
3. Open the T1.1 lesson. Expected: its lab still opens at yaw, pitch and roll 0°, because the lesson passes its own values.

## Part: arm-lab

Route: none
Params: none
Lab: arm-lab, every mode that offers the 2R robot
Figma node: none

### Files

| Path | Kind | Export | Why |
|---|---|---|---|
| packages/rd-core/src/kin/chain.ts | plain TS | none, `planar2R` is already exported | Row 9, robotics math. The caller authorized this edit. In `planar2R` change only `home` to `[0.4, 1.3]`. `PI` stays in use there |
| apps/web/src/widgets/labs/arm-lab/model.ts | plain TS | none, slice-internal | Row 5, a lab. In `ARM_DEFAULTS` change only `q` to `homeOf(planar2R())`. Both names are already in the file |
| apps/web/src/widgets/labs/arm-lab/model.test.ts | plain TS | none | Unit test next to the model. Add one test, change no existing one |

### Content

| Data | Loader or source |
|---|---|
| none | |

### Messages

| Namespace | Keys (en and pl) |
|---|---|
| none | |

### Progress

| Reads | Writes |
|---|---|
| none | none |

### States

| State | What the learner sees |
|---|---|
| before hydration | No change |
| empty | The 2R arm opens at q1 ≈ 22.9°, q2 ≈ 74.5°, with the end effector near (0.792, 1.381) m |
| error | No change |
| locked or coming soon | No change |

### Tests

| File | Covers |
|---|---|
| apps/web/src/widgets/labs/arm-lab/model.test.ts | `ARM_DEFAULTS.q` equals `[0.4, 1.3]` and equals `robotDefaults("2R", [1, 1], [1, 0.8, 0.5]).q` |

### Manual test

1. Open `/en/playground/arm-lab/`. Expected: 2R arm, q1 ≈ 22.9°, q2 ≈ 74.5°, end effector x ≈ 0.792 m, y ≈ 1.381 m, angle ≈ 97.4°.
2. Move q1, then press "Home pose". Expected: the arm returns to the pose of step 1.
3. Switch to "Singularity: pinv vs DLS" and press play. Expected: both arms start on the target at the left end of the dashed line, elbow bent the same way as before the change.
4. Switch to "Trajectory tracking" and press play. Expected: the arm moves onto the circle and the tracking error falls close to zero.
5. Open the T1.4 lesson and press "Home pose" in its lab. Expected: the lab first opens at q = (0.5, 1.2) rad, then goes to q1 ≈ 22.9°, q2 ≈ 74.5°. It never shows q = (0, 90°).

## Design differences

| Design element | Design shows | Blueprint does | Rule that decided |
|---|---|---|---|
| none | | | |

## Self-healed assumptions

| # | Assumption | Why it is safe |
|---|---|---|
| A1 | (25, 35, -15) deg and (0.4, 1.3) rad are free of graded data | A search of `content/` for both literal value sets found no use. Nearest: T1.4 L3 hidden test uses q = (0.4, -1.3) with l2 = 0.7, a different pose |
| A2 | Changing the 2R `home` is safe | Only `arm-lab` reads the 2R `home`. The rd-core tests that read `home` use UR5 or Panda. rd-core tests of (0, 90°) pass that pose explicitly and stay as they are |
| A3 | `ARM_DEFAULTS.q` derives from the preset instead of repeating the numbers | The two values must match, and one source keeps them equal |
| A4 | No e2e spec changes | No spec asserts either default. The specs with uncommitted user changes stay untouched |
| A5 | An old shared playground link that left the pose at its default opens at the new pose | The URL stores only differences from the defaults. No migration is planned for this small fix |

## Open questions

| # | Part | Question | Options |
|---|---|---|---|
| none | | | |
