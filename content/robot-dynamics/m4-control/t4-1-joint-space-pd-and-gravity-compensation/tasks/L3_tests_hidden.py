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
_KP = np.diag([60.0, 30.0]); _KD = np.diag([6.0, 2.0])


def _t41l3_ref(q0, dq0, qd, T, dt):
    q = np.array(q0, float); dq = np.array(dq0, float)
    V = [0.5 * dq @ _arm(q, dq, _L, _m)[0] @ dq + 0.5 * (qd - q) @ _KP @ (qd - q)]
    for _ in range(int(round(T / dt))):
        M, b, g, *_ = _arm(q, dq, _L, _m)
        tau = _KP @ (qd - q) - _KD @ dq + g
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
        M2 = _arm(q, dq, _L, _m)[0]
        V.append(0.5 * dq @ M2 @ dq + 0.5 * (qd - q) @ _KP @ (qd - q))
    return np.array(V)


def test_formulas():
    rng = np.random.default_rng(3)
    A = rng.normal(size=(3, 3)); M = A @ A.T + np.eye(3)
    dq = rng.normal(size=3); e = rng.normal(size=3); Kp = np.diag([5.0, 7.0, 9.0]); Kd = np.diag([1.0, 2.0, 3.0])
    close(lyapunov(dq, e, M, Kp), 0.5 * dq @ M @ dq + 0.5 * e @ Kp @ e, 1e-9)
    close(lyapunov_rate(dq, Kd), -dq @ Kd @ dq, 1e-9)


def test_V_decreases_to_zero():
    global __viz__
    q0 = np.array([-0.5, 1.2]); dq0 = np.array([1.0, -2.0]); qd = np.array([0.4, 0.3])
    t, V = simulate_V(q0, dq0, qd, _KP, _KD, 2.5, 2e-3, _model(_L, _m))
    t = np.asarray(t, float); V = np.asarray(V, float)
    assert V.shape == (1251,) and t.shape == (1251,), f"expected 1251 samples, got {V.shape}"
    ref = _t41l3_ref(q0, dq0, qd, 2.5, 2e-3)
    close(V, ref, 1e-6 * max(1.0, ref[0]))
    rise = float(np.max(np.diff(V)))
    assert rise <= 1e-3 * V[0], f"V increased by {rise:.3g} in one step"
    assert V[-1] < 1e-3 * V[0], f"V did not decay: V_end / V_0 = {V[-1] / V[0]:.3g}"
    __viz__ = {"t": t[::10].tolist(), "V": V[::10].tolist()}


def test_rate_matches_numerical_derivative():
    # at a state with zero error, dV/dt = -dq^T Kd dq (plus a gravity-free check)
    q = np.array([0.2, 0.4]); dq = np.array([0.7, -0.3]); dt = 1e-6
    M, b, g, *_ = _arm(q, dq, _L, _m)
    tau = _KP @ (q - q) - _KD @ dq + g
    ddq = np.linalg.solve(M, tau - b - g)
    q2 = q + dt * dq; dq2 = dq + dt * ddq
    V1 = 0.5 * dq @ M @ dq
    V2 = 0.5 * dq2 @ _arm(q2, dq2, _L, _m)[0] @ dq2 + 0.5 * (q - q2) @ _KP @ (q - q2)
    close(lyapunov_rate(dq, _KD), (V2 - V1) / dt, 1e-3)
