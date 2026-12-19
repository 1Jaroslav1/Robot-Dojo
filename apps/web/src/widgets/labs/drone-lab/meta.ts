/** Registry metadata for the Drone Lab (first mode = default). */
export const meta = {
  title: "Drone Lab",
  description: "X-quadrotor in 3D: rotor-speed sliders (discover yaw), cascaded PID through waypoints in seeded gusty wind, geometric SO(3) control and flips, minimum-snap trajectories, a 6-gate race",
  modes: ["rotors", "cascaded", "geometric", "min-snap", "race"],
  /** content mode names accepted as aliases ("waypoints" becomes "race" when params.gates is set) */
  aliases: { "rotor-sliders": "rotors", waypoints: "cascaded", pid: "cascaded", flips: "geometric", se3: "geometric", minsnap: "min-snap", "minimum-snap": "min-snap", gates: "race" } as Record<string, string>,
};

export default meta;
