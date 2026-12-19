/** Registry metadata for the Dynamics Lab (first mode = default). */
export const meta = {
  title: "Dynamics Lab",
  description: "Pendulum, double pendulum, integrator comparison, cart-pole, 3-DoF arm with payload, free-body T-handle; energy plots and live M(q)",
  modes: ["double-pendulum", "pendulum", "integrators", "cart-pole", "arm", "free-body"],
  /** content mode names accepted as aliases */
  aliases: { "integrator-compare": "integrators", "double_pendulum": "double-pendulum", "t-handle": "free-body", rigid: "free-body" } as Record<string, string>,
};

export default meta;
