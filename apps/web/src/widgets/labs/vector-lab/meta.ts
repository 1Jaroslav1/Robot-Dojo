/** Registry metadata for the Vector Lab (first mode = default). */
export const meta = {
  title: "Vector Lab",
  description: "Two vectors in 3D: dot product as a projection, cross product as an area and a direction, the skew-symmetric matrix, and where they appear in robots: v = ω × r, τ = r × F, Jacobian columns",
  modes: ["dot", "cross", "skew", "velocity", "torque", "jacobian"],
  /** content mode names accepted as aliases */
  aliases: {
    projection: "dot",
    "dot-product": "dot",
    "cross-product": "cross",
    "skew-symmetric": "skew",
    "omega-cross-r": "velocity",
    "point-velocity": "velocity",
    moment: "torque",
    "jacobian-column": "jacobian",
  } as Record<string, string>,
};

export default meta;
