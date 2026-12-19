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
_A = np.array([0.5, 0.5, 0.6]); _W = np.array([2 * np.pi, 4.0, 5.0]); _Q0 = np.array([0.3, 0.6, -0.4])
_DELTAS = [-0.2, -0.1, 0.0, 0.1, 0.2]
_RUNS = {}


def _t42l3_traj(t):
    return _Q0 + _A * np.sin(_W * t), _A * _W * np.cos(_W * t), -_A * _W ** 2 * np.sin(_W * t)


def _t42l3_sim(delta, T=1.0, dt=2e-3):
    key = round(float(delta), 6)
    if key in _RUNS:
        return _RUNS[key]
    model = _model(_L, _m * (1 + delta))
    qd, dqd, _ = _t42l3_traj(0.0)
    q = qd.copy(); dq = dqd.copy()
    ts, qs, qds = [], [], []
    for k in range(int(round(T / dt))):
        t = k * dt
        qd, dqd, ddqd = _t42l3_traj(t)
        ts.append(t); qs.append(q.copy()); qds.append(qd)
        M, b, g, *_ = _arm(q, dq, _L, _m)
        model["_prime"](q, dq)
        tau = np.asarray(ctc(q.copy(), dq.copy(), qd, dqd, ddqd, model, 100.0, 20.0), float)
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
    _RUNS[key] = (np.array(ts), np.array(qs), np.array(qds))
    return _RUNS[key]


def test_sweep_values():
    global __viz__
    rms = np.asarray(rms_sweep(_t42l3_sim, _DELTAS), float)
    ref = np.array([np.sqrt(np.mean((_t42l3_sim(d)[1] - _t42l3_sim(d)[2]) ** 2)) for d in _DELTAS])
    __viz__ = {"delta_percent": [100 * d for d in _DELTAS], "tracking_rms_rad": ref.tolist()}
    close(rms, ref, 1e-9)


def test_degradation_shape():
    r = {d: np.sqrt(np.mean((_t42l3_sim(d)[1] - _t42l3_sim(d)[2]) ** 2)) for d in _DELTAS}
    assert r[0.0] < 3e-3, f"with the exact model the RMS should be ~0 (only integration error), got {r[0.0]:.4g} rad"
    assert r[0.2] > r[0.1] > r[0.0] and r[-0.2] > r[-0.1] > r[0.0], f"RMS must grow with |delta|: {r}"
    assert r[0.2] > 5e-3 and r[-0.2] > 5e-3, "a 20% mass error should degrade tracking visibly"
    assert r[0.2] < 0.05 and r[-0.2] < 0.05, f"CTC with wn = 10 should stay bounded at +-20%: {r}"
