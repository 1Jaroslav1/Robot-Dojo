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

_L = np.array([0.6, 0.4]); _m = np.array([2.0, 1.0])
_KP = np.diag([80.0, 40.0]); _KD = np.diag([16.0, 4.0])
_QD = np.array([0.3, 0.5])


def _t41l2_run(compensate, T=4.0, dt=2e-3):
    q = np.array([-0.2, 0.1]); dq = np.zeros(2)
    hist = []
    for k in range(int(round(T / dt))):
        M, b, g, *_ = _arm(q, dq, _L, _m)
        tau = np.asarray(pd_controller(q.copy(), dq.copy(), _QD.copy(), _KP, _KD, compensate), float)
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
        hist.append(q.copy())
    return np.array(hist)


def test_gravity_matches_plant():
    rng = np.random.default_rng(41)
    for _ in range(5):
        q = rng.uniform(-np.pi, np.pi, 2)
        close(gravity(q), _arm(q, np.zeros(2), _L, _m)[2], 1e-6)


def test_plain_pd_has_offset_and_prediction_matches():
    global __viz__
    h = _t41l2_run(False)
    e_sim = _QD - h[-1]
    assert np.max(np.abs(e_sim)) > 0.05, "plain PD should leave a visible steady-state error"
    e_pred = np.asarray(pd_offset(_QD, _KP), float)
    close(e_pred, e_sim, 2e-3)
    __viz__ = {"t": (np.arange(len(h))[::20] * 2e-3).tolist(), "err_pd_joint1": (_QD[0] - h[::20, 0]).tolist()}


def test_pd_with_gravity_compensation_has_no_offset():
    global __viz__
    h = _t41l2_run(True)
    e = _QD - h[-1]
    assert np.max(np.abs(e)) < 1e-3, f"steady-state error with compensation {np.abs(e).max():.4f} rad"
    __viz__ = dict(globals().get("__viz__") or {}, err_pdg_joint1=(_QD[0] - h[::20, 0]).tolist())
