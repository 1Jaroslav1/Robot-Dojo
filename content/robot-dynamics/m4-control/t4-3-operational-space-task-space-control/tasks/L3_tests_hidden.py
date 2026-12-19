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

_L = np.array([0.4, 0.35, 0.3, 0.15]); _m = np.array([2.0, 1.5, 1.0, 0.5])
_XD = np.array([0.55, 0.45, 0.6]); _QP = np.array([0.6, 1.2, -0.6, -0.4])


def _t43l3_run(Kq, T=2.0, dt=2e-3):
    model = _model(_L, _m, pose=True)
    q = np.array([0.1, 0.9, 0.3, 0.1]); dq = np.zeros(4)
    errs, dists = [], []
    for k in range(int(round(T / dt))):
        M, b, g, J, a, x = model["_prime"](q, dq)
        e = _XD - x
        errs.append(e.copy()); dists.append(np.linalg.norm(_QP - q))
        tau = np.asarray(osc_pose_controller(q.copy(), dq.copy(), _XD, model, 100.0, 20.0, _QP, Kq, 3.0), float)
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
    return np.array(errs), np.array(dists), q


def test_pose_converges():
    errs, d, q = _t43l3_run(30.0)
    assert np.linalg.norm(errs[-1][:2]) < 1e-3, f"position error {1000 * np.linalg.norm(errs[-1][:2]):.2f} mm"
    assert abs(errs[-1][2]) < 1e-3, f"orientation error {errs[-1][2]:.4f} rad"


def test_posture_lives_in_null_space():
    global __viz__
    e_post, d_post, _ = _t43l3_run(30.0)
    e_free, d_free, _ = _t43l3_run(0.0)
    __viz__ = {"t": (np.arange(len(d_post))[::5] * 2e-3).tolist(),
               "posture_distance_with_task": d_post[::5].tolist(), "posture_distance_without": d_free[::5].tolist(),
               "pose_error_norm": np.linalg.norm(e_post[::5], axis=1).tolist()}
    diff = float(np.max(np.abs(e_post - e_free)))
    assert diff < 1e-3, f"the posture task changes the end-effector motion by {diff:.4f}: it is not in the null space"
    assert d_post[-1] < d_free[-1] - 0.05, f"posture task has no effect: {d_post[-1]:.3f} vs {d_free[-1]:.3f}"
