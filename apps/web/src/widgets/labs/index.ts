/**
 * Lab registry. The web shell imports only `labRegistry` and `getLab` from here.
 * All labs load client-only through dynamic import.
 */
import type { LabDefinition, WidgetId } from "@/shared/lab/contract";

import { meta as dynamicsMeta } from "./dynamics-lab/meta";
import { meta as controlMeta } from "./control-lab/meta";
import { meta as leggedMeta } from "./legged-lab/meta";
import { meta as droneMeta } from "./drone-lab/meta";
import { meta as vectorMeta } from "./vector-lab/meta";
import { meta as matrixMeta } from "./matrix-lab/meta";
import { meta as mathMeta } from "./math-lab/meta";

export const labRegistry: Record<WidgetId, LabDefinition> = {
  "frame-lab": {
    id: "frame-lab",
    title: "Frame Lab",
    description: "Rotate frames with any representation, see conversions, gimbal lock, SLERP",
    // content aliases also accepted: representations, frames, omega, … (see frame-lab/model.ts)
    modes: ["euler-zyx", "euler-xyz", "angle-axis", "rotation-vector", "quaternion", "rotmat", "slerp", "frame-tree", "angular-velocity"],
    load: () => import("./frame-lab"),
  },
  "arm-lab": {
    id: "arm-lab",
    title: "Arm Lab",
    description: "Pick a robot, drag joints or target, see FK/IK/Jacobian/ellipsoids/workspace",
    // content aliases also accepted: forward-kinematics, inverse-differential, trajectory-tracking, … (see arm-lab/model.ts); params.hero = true for the landing hero
    modes: ["fk", "jacobian", "manipulability", "ik-dls", "redundancy", "trajectory"],
    load: () => import("./arm-lab"),
  },
  "dynamics-lab": { id: "dynamics-lab", title: dynamicsMeta.title, description: dynamicsMeta.description, modes: dynamicsMeta.modes, load: () => import("./dynamics-lab") },
  "control-lab": { id: "control-lab", title: controlMeta.title, description: controlMeta.description, modes: controlMeta.modes, load: () => import("./control-lab") },
  "legged-lab": { id: "legged-lab", title: leggedMeta.title, description: leggedMeta.description, modes: leggedMeta.modes, load: () => import("./legged-lab") },
  "drone-lab": { id: "drone-lab", title: droneMeta.title, description: droneMeta.description, modes: droneMeta.modes, load: () => import("./drone-lab") },
  "vector-lab": { id: "vector-lab", title: vectorMeta.title, description: vectorMeta.description, modes: vectorMeta.modes, load: () => import("./vector-lab") },
  "matrix-lab": { id: "matrix-lab", title: matrixMeta.title, description: matrixMeta.description, modes: matrixMeta.modes, load: () => import("./matrix-lab") },
  "math-lab": { id: "math-lab", title: mathMeta.title, description: mathMeta.description, modes: mathMeta.modes, load: () => import("./math-lab") },
};

export function getLab(id: WidgetId): LabDefinition {
  return labRegistry[id];
}
