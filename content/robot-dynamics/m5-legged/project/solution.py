import numpy as np


def stance_forces(state, feet, stance, v_des, P):
    """(4, 2) ground forces (fx, fz) on the robot for the stance feet."""
    x, z, th, vx, vz, w = state
    m, I, g = P["m"], P["I"], P["g"]
    al = P.get("slope", 0.0)
    z_ref = np.tan(al) * x + P["z0"]
    W = np.array([m * 4.0 * (v_des - vx),
                  m * (g + 150.0 * (z_ref - z) - 25.0 * (vz - np.tan(al) * vx)),
                  I * (-150.0 * th - 25.0 * w)])
    idx = [i for i in range(4) if stance[i]]
    A = np.zeros((3, 2 * len(idx)))
    for c, i in enumerate(idx):
        r = feet[i] - state[:2]
        A[:, 2 * c:2 * c + 2] = [[1, 0], [0, 1], [-r[1], r[0]]]
    f = np.linalg.lstsq(A, W, rcond=None)[0].reshape(-1, 2)
    # clip into the friction cone of the (possibly sloped) ground
    n = np.array([-np.sin(al), np.cos(al)]); t = np.array([np.cos(al), np.sin(al)])
    fn = np.clip(f @ n, 0.0, P["fmax"])
    ft = np.clip(f @ t, -0.98 * P["mu"] * fn, 0.98 * P["mu"] * fn)
    out = np.zeros((4, 2))
    out[idx] = fn[:, None] * n + ft[:, None] * t
    return out


def footstep(state, hip_x, t_left, v_des, P):
    """Raibert heuristic: hip at touch-down + half a stance + velocity feedback, clamped to the leg reach."""
    vx = state[3]
    k = P.get("k_raibert", 0.05)
    reach = 0.9 * np.sqrt(P["Lmax"] ** 2 - P["z0"] ** 2)
    off = vx * P["T_stance"] / 2 + k * (vx - v_des)
    return hip_x + vx * t_left + float(np.clip(off, -reach, reach))
