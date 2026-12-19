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
_K = np.diag([300.0, 500.0]); _D = np.diag([40.0, 50.0])


def _t44l2_run(push, T=3.0, dt=2e-3, t_release=1.5):
    model = _model(_L, _m)
    q = np.array([0.1, 1.2]); dq = np.zeros(2)
    x0 = _arm(q, dq, _L, _m)[5].copy()
    xs = []
    for k in range(int(round(T / dt))):
        M, b, g, J, a, tip = model["_prime"](q, dq)
        xs.append(tip - x0)
        F = push if k * dt < t_release else np.zeros(2)
        tau = np.asarray(impedance_controller(q.copy(), dq.copy(), x0, model, _K, _D), float)
        dq = dq + dt * np.linalg.solve(M, tau + J.T @ F - b - g)
        q = q + dt * dq
    return np.array(xs)


def test_holds_position_without_push():
    d = _t44l2_run(np.zeros(2), T=1.0)
    assert np.max(np.abs(d)) < 1e-4, f"drifts {1000 * np.max(np.abs(d)):.3f} mm with no push: is gravity compensated?"


def test_spring_behaviour_under_push_and_return():
    global __viz__
    F = np.array([6.0, -5.0])
    d = _t44l2_run(F)
    __viz__ = {"t": (np.arange(len(d))[::10] * 2e-3).tolist(), "dx_mm": (1000 * d[::10, 0]).tolist(), "dy_mm": (1000 * d[::10, 1]).tolist()}
    i_push = int(1.5 / 2e-3) - 1
    close(d[i_push], np.linalg.solve(_K, F), 1e-3)          # steady deflection = K^-1 F within 1 mm
    assert np.max(np.abs(d[-1])) < 1e-3, f"does not return to x0 after release: {1000 * np.abs(d[-1]).max():.2f} mm"
