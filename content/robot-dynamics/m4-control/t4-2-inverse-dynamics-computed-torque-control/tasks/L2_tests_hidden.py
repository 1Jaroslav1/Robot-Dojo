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
_A = np.array([0.4, 0.5, 0.6]); _W = np.array([2.0, 3.0, 4.0]); _Q0 = np.array([0.3, 0.6, -0.4])


def _t42_traj(t):
    return _Q0 + _A * np.sin(_W * t), _A * _W * np.cos(_W * t), -_A * _W ** 2 * np.sin(_W * t)


def _t42l2_run(e0, Kp, Kd, T=1.0, dt=1e-3):
    model = _model(_L, _m)
    qd, dqd, _ = _t42_traj(0.0)
    q = qd + e0; dq = dqd.copy()
    ts, es = [0.0], [q - qd]
    for k in range(int(round(T / dt))):
        t = k * dt
        qd, dqd, ddqd = _t42_traj(t)
        M, b, g, *_ = model["_prime"](q, dq)
        tau = np.asarray(ctc(q.copy(), dq.copy(), qd, dqd, ddqd, model, Kp, Kd), float)
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
        ts.append((k + 1) * dt); es.append(q - _t42_traj((k + 1) * dt)[0])
    return np.array(ts), np.array(es)


def test_matrix_gains_accepted():
    model = _model(_L, _m)
    q = np.array([0.1, 0.2, 0.3]); dq = np.array([0.3, -0.2, 0.1])
    tau = np.asarray(ctc(q, dq, q + 0.1, dq, np.zeros(3), model, 100.0 * np.eye(3), 20.0 * np.eye(3)), float)
    M, b, g, *_ = _arm(q, dq, _L, _m)
    close(tau, M @ (100 * 0.1 * np.ones(3)) + b + g, 1e-8)


def test_tracking_with_predictable_damping():
    global __viz__
    e0 = np.array([0.05, -0.05, 0.08])
    t, e = _t42l2_run(e0, 100.0, 20.0)
    ref = e0[None, :] * ((1 + 10 * t) * np.exp(-10 * t))[:, None]
    __viz__ = {"t": t[::10].tolist(), "e1": e[::10, 0].tolist(), "e2": e[::10, 1].tolist(),
               "e3": e[::10, 2].tolist(), "e1_ideal": ref[::10, 0].tolist()}
    dev = float(np.max(np.abs(e - ref)))
    assert dev < 2e-3, f"error does not follow e0 (1 + wn t) exp(-wn t): max deviation {dev:.4f} rad"
    assert np.max(np.abs(e[-1])) < 1e-3, f"tracking error at t = 1 s: {np.abs(e[-1]).max():.4f} rad"
