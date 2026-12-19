import numpy as np

# ---- test plant: planar arm, point mass m[i] at the tip of link i, gravity -y, g = 9.81 ----
# M(q) q'' + b(q, q') + g(q) = tau + J^T F_ext   (DECISIONS.md P7, P8)
import math
import numpy as np

_G0 = 9.81


def _arm(q, dq, L, m):
    """Return M, b, g, J_tip (2xn), Jdot_dq_tip (2,), tip (2,)."""
    n = len(L)
    th = np.cumsum(q); w2 = np.cumsum(dq) ** 2
    c = np.cos(th); s = np.sin(th)
    lc = L * c; ls = L * s
    S = np.triu(np.ones((n, n)))                     # S[j, a] = 1 for a >= j
    mt = np.cumsum(m[::-1])[::-1]                     # mass carried by link a and beyond
    mu = mt[np.maximum.outer(np.arange(n), np.arange(n))]
    ll = np.outer(L, L)
    dth = th[None, :] - th[:, None]                   # theta_c - theta_a
    M = S @ (mu * ll * np.cos(dth)) @ S.T
    b = -S @ ((mu * ll * np.sin(dth)) @ w2)
    g = _G0 * (S @ (mt * lc))
    J = np.vstack((-(S @ ls), S @ lc))
    a = -np.array([lc @ w2, ls @ w2])
    tip = np.array([lc.sum(), ls.sum()])
    return M, b, g, J, a, tip


def _model(L, m, pose=False):
    """Model dict handed to the learner's controller. Keys: n, M(q), b(q, dq), g(q),
    J(q), Jdot_dq(q, dq), fk(q). Position task: fk -> (x, y), J is 2xn.
    pose=True: fk -> (x, y, phi) with phi = q1 + ... + qn, J is 3xn."""
    L = np.asarray(L, float); m = np.asarray(m, float); n = len(L)
    cache = {"k": None, "v": None}

    def get(q, dq=None):
        q = np.asarray(q, float)
        kq = q.tobytes()
        k = cache["k"]
        if k is not None and k[0] == kq and (dq is None or k[1] == np.asarray(dq, float).tobytes()):
            return cache["v"]
        d = np.zeros(n) if dq is None else np.asarray(dq, float)
        M, b, g, J, a, tip = _arm(q, d, L, m)
        if pose:
            J = np.vstack((J, np.ones(n))); a = np.append(a, 0.0); tip = np.append(tip, q.sum())
        cache["k"] = (kq, d.tobytes()); cache["v"] = (M, b, g, J, a, tip)
        return cache["v"]

    return {
        "n": n,
        "M": lambda q: get(q)[0].copy(),
        "b": lambda q, dq: get(q, dq)[1].copy(),
        "g": lambda q: get(q)[2].copy(),
        "J": lambda q: get(q)[3].copy(),
        "Jdot_dq": lambda q, dq: get(q, dq)[4].copy(),
        "fk": lambda q: get(q)[5].copy(),
        "_prime": get,
    }
# ---- end of test plant ----

_L = np.array([0.5, 0.4, 0.3]); _m = np.array([2.0, 1.5, 1.0])
_C = np.array([0.6, 0.3]); _R = 0.1; _W = np.pi        # period 2 s


def _t43_circle(t):
    c, s = np.cos(_W * t), np.sin(_W * t)
    return _C + _R * np.array([c, s]), _R * _W * np.array([-s, c]), -_R * _W ** 2 * np.array([c, s])


def _t43_ik(x, q):
    for _ in range(100):
        M, b, g, J, a, tip = _arm(q, np.zeros(3), _L, _m)
        q = q + J.T @ np.linalg.solve(J @ J.T + 1e-6 * np.eye(2), x - tip)
    return q


def _t43l2_run(T=2.0, dt=1e-3):
    model = _model(_L, _m)
    q = _t43_ik(_t43_circle(0.0)[0], np.array([0.2, 0.9, 0.9])); dq = np.zeros(3)
    ts, err, xs, ys = [], [], [], []
    for k in range(int(round(T / dt))):
        t = k * dt
        xd, dxd, ddxd = _t43_circle(t)
        M, b, g, J, a, tip = model["_prime"](q, dq)
        ts.append(t); err.append(np.linalg.norm(tip - xd)); xs.append(tip[0]); ys.append(tip[1])
        tau = np.asarray(osc_controller(q.copy(), dq.copy(), xd, dxd, ddxd, model, 400.0, 40.0, 2.0), float)
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
    return np.array(ts), np.array(err), np.array(xs), np.array(ys), q


def test_one_step_torque():
    model = _model(_L, _m)
    q = np.array([0.3, 0.7, 0.5]); dq = np.array([0.4, -0.3, 0.2])
    xd, dxd, ddxd = np.array([0.62, 0.33]), np.array([0.1, -0.1]), np.array([0.5, 0.2])
    tau = np.asarray(osc_controller(q, dq, xd, dxd, ddxd, model, 400.0, 40.0, 2.0), float)
    M, b, g, J, a, tip = _arm(q, dq, _L, _m)
    ddq = np.linalg.solve(M, tau - b - g)
    xdd = J @ ddq + a
    close(xdd, ddxd + 40 * (dxd - J @ dq) + 400 * (xd - tip), 1e-6)   # decoupled task dynamics


def test_circle_tracking_below_5mm():
    global __viz__
    t, e, xs, ys, q = _t43l2_run()
    __viz__ = {"t": t[::20].tolist(), "error_mm": (1000 * e[::20]).tolist(), "x": xs[::20].tolist(), "y": ys[::20].tolist()}
    emax = float(np.max(e[t >= 0.5]))
    assert emax < 5e-3, f"max tracking error after 0.5 s: {1000 * emax:.2f} mm (need < 5 mm)"
    assert np.all(np.isfinite(q)), "simulation blew up"
