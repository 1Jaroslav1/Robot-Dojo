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
_YT = -0.3; _KE = 5000.0; _CE = 30.0; _FD = 10.0


def _t44l3_path(t):
    w = 2 * np.pi / 2.0
    return 0.6 + 0.1 * np.sin(w * t), 0.1 * w * np.cos(w * t), -0.1 * w * w * np.sin(w * t)


def _t44l3_run(T=3.0, dt=2e-3, mass_scale=1.0):
    model = _model(_L, _m)
    mt = _m * np.array([1.0, mass_scale])
    q = np.array([-0.55, 1.15])
    for _ in range(60):  # start 1 cm above the table at x = 0.6
        M, b, g, J, a, tip = _arm(q, np.zeros(2), _L, _m)
        q = q + np.linalg.solve(J, np.array([0.6, _YT + 0.01]) - tip)
    dq = np.linalg.solve(_arm(q, np.zeros(2), _L, _m)[3], np.array([_t44l3_path(0.0)[1], 0.0]))
    ts, Fs, ex = [], [], []
    for k in range(int(round(T / dt))):
        t = k * dt
        M, b, g, J, a, tip = _arm(q, dq, _L, mt)
        model["_prime"](q, dq)
        v = J @ dq
        Fn = max(0.0, _KE * (_YT - tip[1]) - _CE * v[1]) if tip[1] < _YT else 0.0
        xd, dxd, ddxd = _t44l3_path(t)
        ts.append(t); Fs.append(Fn); ex.append(tip[0] - xd)
        tau = np.asarray(hybrid_controller(q.copy(), dq.copy(), xd, dxd, ddxd, Fn, _FD, model), float)
        dq = dq + dt * np.linalg.solve(M, tau + J.T @ np.array([0.0, Fn]) - b - g)
        q = q + dt * dq
    return np.array(ts), np.array(Fs), np.array(ex)


def test_presses_10N_while_sliding():
    global __viz__
    t, F, ex = _t44l3_run()
    __viz__ = {"t": t[::5].tolist(), "force_N": F[::5].tolist(), "x_error_mm": (1000 * ex[::5]).tolist()}
    w = t >= 1.0
    assert np.min(F[w]) >= 9.0 and np.max(F[w]) <= 11.0, \
        f"contact force left 10 +- 1 N after 1 s: min {np.min(F[w]):.2f}, max {np.max(F[w]):.2f} N"
    assert np.max(np.abs(ex[w])) < 5e-3, f"sliding error {1000 * np.max(np.abs(ex[w])):.2f} mm (need < 5 mm)"
