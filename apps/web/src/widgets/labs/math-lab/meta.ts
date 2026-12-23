/** Registry metadata for the Math Lab (first mode = default). */
export const meta = {
  title: "Math Lab",
  description: "Interactive refreshers for module 0: linear systems and least squares, eigenvalues and the SVD, gradients and Jacobians, integrators, centre of mass and inertia, NumPy broadcasting",
  modes: ["system", "lstsq", "eigen", "gradient", "jacobian", "integrators", "inertia", "broadcast"],
  /** content mode names accepted as aliases */
  aliases: {
    rank: "system",
    "null-space": "system",
    "linear-system": "system",
    "least-squares": "lstsq",
    fit: "lstsq",
    svd: "eigen",
    eigenvalues: "eigen",
    ellipse: "eigen",
    derivative: "gradient",
    "partial-derivatives": "gradient",
    linearisation: "jacobian",
    linearization: "jacobian",
    ode: "integrators",
    euler: "integrators",
    rk4: "integrators",
    mass: "inertia",
    "center-of-mass": "inertia",
    "centre-of-mass": "inertia",
    shapes: "broadcast",
    numpy: "broadcast",
  } as Record<string, string>,
};

export default meta;
