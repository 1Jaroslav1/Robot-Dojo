import numpy as np

# ---- provided: planar quadruped simulator (single rigid body + massless legs) ----
TROT = dict(m=9.0, I=0.12, hip_x=(0.19, 0.19, -0.19, -0.19), z0=0.30, Lmax=0.38, mu=0.6,
            T_stance=0.18, T_swing=0.18, offsets=(0.0, 0.5, 0.5, 0.0), fmax=250.0, g=9.81,
            swing_height=0.06, dt=0.002, k_raibert=0.05)

def _hips(state, P):
    x, z, th = state[0], state[1], state[2]
    c, s = np.cos(th), np.sin(th)
    return np.array([[x + c * hx, z + s * hx] for hx in P["hip_x"]])

def _ground(x, P):
    return np.tan(P.get("slope", 0.0)) * x

def _stance_flags(t, P):
    if P.get("gait", "trot") == "stand":
        return np.ones(4, bool)
    T = P["T_stance"] + P["T_swing"]; duty = P["T_stance"] / T
    return np.array([((t / T + o) % 1.0) < duty for o in P["offsets"]])

def simulate_trot(stance_forces, footstep, v_des, T, P=TROT, push=None):
    """Run the trot. stance_forces(state, feet, stance, v_des, P) -> (4, 2) ground forces (fx, fz) on the robot;
    footstep(state, hip_x, t_left, v_des, P) -> touchdown x (world); called every step of a swing,
    hip_x = current hip x, t_left = time until touch-down.
    push = (t_push, delta_vx). Returns a dict of logs and 'fell' / 'reason'."""
    dt = P["dt"]; n = int(round(T / dt))
    st = np.array([0.0, P["z0"], 0.0, 0.0, 0.0, 0.0])   # x, z, theta, vx, vz, omega
    feet = np.array([[h[0], _ground(h[0], P)] for h in _hips(st, P)])
    al = P.get("slope", 0.0); nrm = np.array([-np.sin(al), np.cos(al)]); tan_ = np.array([np.cos(al), np.sin(al)])
    lift = feet.copy(); target = feet[:, 0].copy(); t_lift = np.zeros(4)
    prev = _stance_flags(0.0, P)
    for i in range(4):
        if not prev[i]:
            target[i] = footstep(st.copy(), _hips(st, P)[i, 0], P["T_swing"], v_des, P)
    log = {"t": [], "x": [], "z": [], "theta": [], "vx": [], "feet_x": [], "stance": []}
    x_stop = P.get("x_stop", None)
    out = {"fell": False, "reason": ""}
    pushed = False
    for k in range(n):
        t = k * dt
        if push is not None and not pushed and t >= push[0]:
            st[3] += push[1]; pushed = True
        stance = _stance_flags(t, P)
        for i in range(4):
            if prev[i] and not stance[i]:          # lift-off
                lift[i] = feet[i]; t_lift[i] = t
            if not prev[i] and stance[i]:          # touch-down
                feet[i] = [target[i], _ground(target[i], P)]
        prev = stance
        hips = _hips(st, P)
        for i in range(4):
            if not stance[i]:
                t_left = max(0.0, P["T_swing"] - (t - t_lift[i]))
                target[i] = float(footstep(st.copy(), hips[i, 0], t_left, v_des, P))
                s_ = min(1.0, (t - t_lift[i]) / P["T_swing"]); b = 3 * s_ ** 2 - 2 * s_ ** 3
                xs = lift[i, 0] + (target[i] - lift[i, 0]) * b
                feet[i] = [xs, _ground(xs, P) + 64 * P["swing_height"] * s_ ** 3 * (1 - s_) ** 3]
        f_all = np.asarray(stance_forces(st.copy(), feet.copy(), stance.copy(), v_des, P), float).reshape(4, 2)
        F = np.zeros(2); Mo = 0.0
        for i in range(4):
            if not stance[i]:
                continue
            d = hips[i] - feet[i]
            if np.hypot(d[0], d[1]) > P["Lmax"]:
                out.update(fell=True, reason=f"leg {i} over-extended at t={t:.2f}s"); break
            f = f_all[i]
            fn, ft = f @ nrm, f @ tan_
            if fn < -1e-6 or fn > P["fmax"] or abs(ft) > P["mu"] * fn + 1e-6:
                out.update(fell=True, reason=f"foot {i} slipped (force {f.round(1).tolist()} outside the friction cone) at t={t:.2f}s"); break
            F += f; r = feet[i] - st[:2]; Mo += r[0] * f[1] - r[1] * f[0]
        if out["fell"]:
            break
        acc = F / P["m"] - np.array([0.0, P["g"]]); alpha = Mo / P["I"]
        st[3:5] += dt * acc; st[5] += dt * alpha
        st[0:3] += dt * st[3:6]
        if not (0.5 * P["z0"] < st[1] - _ground(st[0], P) < P["Lmax"] + 0.05) or abs(st[2]) > 0.5:
            out.update(fell=True, reason=f"body out of bounds at t={t:.2f}s"); break
        if x_stop is not None and st[0] >= x_stop:
            out["reached"] = True
        if k % 5 == 0 or out.get("reached"):
            log["t"].append(t); log["x"].append(st[0]); log["z"].append(st[1]); log["theta"].append(st[2])
            log["vx"].append(st[3]); log["feet_x"].append(feet[:, 0].tolist()); log["stance"].append(stance.astype(int).tolist())
        if out.get("reached"):
            break
    out.update({k_: np.array(v) for k_, v in log.items()})
    return out
# ------------------------------------------------------------------------------------------

# Project robot (about the size of a small ANYmal-class quadruped)
ROBOT = dict(m=40.0, I=1.6, hip_x=(0.3, 0.3, -0.3, -0.3), z0=0.45, Lmax=0.6, mu=0.6,
             T_stance=0.25, T_swing=0.25, offsets=(0.0, 0.5, 0.5, 0.0), fmax=800.0, g=9.81,
             swing_height=0.08, dt=0.004, k_raibert=0.05, slope=0.0, gait="trot")


__viz__ = {}

def test_slope_stand():
    P = dict(ROBOT, gait="stand", slope=np.radians(15.0))
    r = simulate_trot(stance_forces, footstep, 0.0, 3.0, P)
    assert not r["fell"], "15 deg slope: " + r["reason"]
    drift = np.hypot(r["x"] - r["x"][0], r["z"] - r["z"][0]).max()
    assert drift < 0.01, f"body drifted {drift * 100:.1f} cm on the slope"
    assert np.abs(r["theta"]).max() < 0.02, "body tilted on the slope"
    __viz__.update({"slope_t": r["t"].tolist(), "slope_x": r["x"].tolist()})

def test_trot_5m():
    P = dict(ROBOT, x_stop=5.0)
    r = simulate_trot(stance_forces, footstep, 0.6, 14.0, P)
    assert not r["fell"], "trot: " + r["reason"]
    assert r["x"][-1] >= 5.0, f"only {r['x'][-1]:.2f} m in 14 s"
    __viz__.update({"trot_t": r["t"].tolist(), "trot_x": r["x"].tolist(), "trot_vx": r["vx"].tolist(), "trot_z": r["z"].tolist()})

def _push(dv):
    t_push = 1.5
    r = simulate_trot(stance_forces, footstep, 0.5, t_push + 1.8, ROBOT, push=(t_push, dv))
    assert not r["fell"], f"push of {dv * ROBOT['m']:+.0f} N s: " + r["reason"]
    late = r["t"] > t_push + 1.5
    v = r["vx"][late].mean()
    assert abs(v - 0.5) < 0.1, f"speed after the push {v:.2f} m/s (want 0.5 +- 0.1)"
    return r

def test_push_forward_50Ns():
    r = _push(50.0 / ROBOT["m"])
    __viz__.update({"push_t": r["t"].tolist(), "push_vx": r["vx"].tolist()})

def test_push_backward_50Ns():
    _push(-50.0 / ROBOT["m"])
