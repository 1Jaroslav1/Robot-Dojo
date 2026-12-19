/** Registry metadata for the Control Lab (first mode = default). */
export const meta = {
  title: "Control Lab",
  description: "2R/3R arm under gravity: joint PD (+ gravity compensation), computed torque, operational-space control, impedance against a wall, hybrid force/position wiping; payload change",
  modes: ["pd", "computed-torque", "osc", "impedance", "hybrid"],
  /** content mode / controller names accepted as aliases */
  aliases: {
    "joint-pd": "pd",
    "pd-g": "pd",
    ctc: "computed-torque",
    "inverse-dynamics": "computed-torque",
    "operational-space": "osc",
    force: "hybrid",
    "hybrid-force": "hybrid",
    wiping: "hybrid",
  } as Record<string, string>,
};

export default meta;
