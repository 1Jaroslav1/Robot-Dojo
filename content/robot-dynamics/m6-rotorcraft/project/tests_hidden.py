import numpy as np

PARAMS = {"m": 1.0, "g": 9.81, "J": np.diag([0.01, 0.01, 0.02]), "L": 0.2, "c": 0.02, "f_max": 5.0}
GATES = np.array([[2.0, 0.0, 1.5], [4.0, 2.0, 2.0], [2.5, 4.0, 1.2],
                  [0.0, 4.0, 2.5], [-2.0, 2.0, 1.5], [0.0, 0.0, 1.0]])
C_D, DT, T_MAX, GATE_TOL = 0.3, 0.02, 25.0, 0.15
ARENA = (8.0, 8.0, 5.0)


def _wind(seed):
    if seed is None:
        return lambda t: np.array([3.0, 0.0, 0.0])
    rng = np.random.default_rng(seed)
    ang = rng.uniform(0, 2 * np.pi); mean = rng.uniform(1.5, 2.5) * np.array([np.cos(ang), np.sin(ang), 0.0])
    fr = rng.uniform(0.3, 2.0, size=(3, 3)); ph = rng.uniform(0, 2 * np.pi, size=(3, 3))
    amp = np.array([1.0, 1.0, 0.3])

    def w(t):
        v = mean + amp * np.sum(np.sin(fr * t + ph), axis=1) / 3.0
        n = np.linalg.norm(v)
        return v * (3.0 / n) if n > 3.0 else v
    return w


def _R(q):
    w, x, y, z = q
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                     [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                     [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])


def _fly(seed):
    p = PARAMS; m, g, J = p["m"], p["g"], p["J"]; Ji = np.linalg.inv(J)
    d = p["L"] / np.sqrt(2); c = p["c"]
    A = np.array([[1, 1, 1, 1], [-d, d, d, -d], [-d, -d, d, d], [-c, c, -c, c]])
    wind = _wind(seed)
    ctrl = RacingController(dict(p), GATES.copy())
    s = np.zeros(13); s[0:3] = [0.0, -1.0, 1.0]; s[6] = 1.0
    active, dmin, errs, t_near = 0, np.inf, [], None
    traj = []; collided = None
    t = 0.0
    while t < T_MAX:
        f = np.clip(np.asarray(ctrl.update(t, s.copy(), DT), float).ravel(), 0.0, p["f_max"])
        wr = A @ f
        wt = wind(t)

        def F(x):
            v, q, w = x[3:6], x[6:10], x[10:13]
            acc = wr[0] / m * _R(q / np.linalg.norm(q))[:, 2] - [0, 0, g] - C_D / m * (v - wt)
            qd = 0.5 * np.array([-q[1]*w[0] - q[2]*w[1] - q[3]*w[2], q[0]*w[0] + q[2]*w[2] - q[3]*w[1],
                                 q[0]*w[1] - q[1]*w[2] + q[3]*w[0], q[0]*w[2] + q[1]*w[1] - q[2]*w[0]])
            return np.concatenate([v, acc, qd, Ji @ (wr[1:] - np.cross(w, J @ w))])
        k1 = F(s); k2 = F(s + DT / 2 * k1); k3 = F(s + DT / 2 * k2); k4 = F(s + DT * k3)
        s = s + DT / 6 * (k1 + 2 * k2 + 2 * k3 + k4); s[6:10] /= np.linalg.norm(s[6:10])
        t += DT
        traj.append(s[0:3].copy())
        if not np.all(np.isfinite(s)):
            collided = "simulation diverged"; break
        if s[2] < 0.0 or abs(s[0]) > ARENA[0] or abs(s[1]) > ARENA[1] or s[2] > ARENA[2]:
            collided = f"left the arena / hit the ground at t = {t:.2f} s, p = {np.round(s[:3], 2).tolist()}"; break
        dist = np.linalg.norm(s[0:3] - GATES[active])
        dmin = min(dmin, dist)
        last = active == len(GATES) - 1
        if last and t_near is None and dist < 0.3:
            t_near = t                       # final gate: score the closest approach over the next second
        if (dmin < 1.0 and dist > dmin + 0.5) or (t_near is not None and t > t_near + 1.0):
            errs.append(dmin)
            if last:
                break
            active += 1; dmin = np.inf
    while len(errs) < len(GATES):
        errs.append(dmin if len(errs) == active else np.inf)
        dmin = np.inf
    return np.array(errs), collided, np.array(traj), t


_cache = {}


def _result(seed):
    if seed not in _cache:
        _cache[seed] = _fly(seed)
    return _cache[seed]


def _check(seed):
    errs, collided, traj, t = _result(seed)
    assert collided is None, collided
    bad = [(i + 1, round(float(e), 3)) for i, e in enumerate(errs) if not e < GATE_TOL]
    assert not bad, f"gate errors over 15 cm (gate, metres): {bad}; all errors {np.round(errs, 3).tolist()}"


def test_gates_steady_3ms_wind():
    _check(None)


def test_gates_random_wind_seed_7():
    errs, collided, traj, t = _result(7)
    globals()["__viz__"] = {"x": traj[::3, 0].tolist(), "y": traj[::3, 1].tolist(), "z": traj[::3, 2].tolist(),
                            "gate_x": GATES[:, 0].tolist(), "gate_y": GATES[:, 1].tolist(), "gate_z": GATES[:, 2].tolist(),
                            "gate_error_cm": [float(min(e, 9.99) * 100) for e in errs], "finish_time_s": [float(t)]}
    _check(7)
