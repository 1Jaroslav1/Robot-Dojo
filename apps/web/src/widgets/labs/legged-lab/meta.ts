/** Registry metadata for the Legged Lab (first mode = default). */
export const meta = {
  title: "Legged Lab",
  description: "Planar quadruped (and biped) in the sagittal plane: static balance on a slope with support interval, friction cones and the force QP; fixed-feet base motion; floating-base drop; trot with gait diagram and push",
  modes: ["static-balance", "contacts", "falling", "trot"],
  /** content mode names accepted as aliases */
  aliases: { "floating-base-dynamics": "falling", "floating-base": "falling", drop: "falling", balance: "static-balance", locomotion: "trot", "fixed-feet": "contacts" } as Record<string, string>,
};

export default meta;
