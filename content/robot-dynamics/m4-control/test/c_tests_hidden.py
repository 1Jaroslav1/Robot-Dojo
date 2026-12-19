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


def test_statement_state():
    L = np.array([0.6, 0.4]); m = np.array([2.0, 1.0])
    q = np.array([0.3, 1.1]); dq = np.array([0.5, -0.4])
    M, b, g, J, a, x = _arm(q, dq, L, m)
    dx = J @ dq
    x_d = np.array([0.45, 0.55]); dx_d = np.zeros(2); ddx_d = np.zeros(2)
    Kp = np.diag([100.0, 100.0]); Kd = np.diag([20.0, 20.0])
    Lam, tau = osc_torque(J, M, a, b, g, x, dx, x_d, dx_d, ddx_d, Kp, Kd)
    close(Lam, np.linalg.inv(J @ np.linalg.inv(M) @ J.T), 1e-6)
    ddq = np.linalg.solve(M, np.asarray(tau, float) - b - g)
    close(J @ ddq + a, Kd @ (dx_d - dx) + Kp @ (x_d - x), 1e-6)    # decoupled task dynamics


def test_random_states():
    rng = np.random.default_rng(4)
    for _ in range(4):
        A = rng.normal(size=(2, 2)); M = A @ A.T + np.eye(2); J = rng.normal(size=(2, 2)) + 2 * np.eye(2)
        dJdq, b, g, x, dx, xd, dxd, ddxd = rng.normal(size=(8, 2))
        Kp = np.diag(rng.uniform(50, 200, 2)); Kd = np.diag(rng.uniform(5, 30, 2))
        Lam, tau = osc_torque(J, M, dJdq, b, g, x, dx, xd, dxd, ddxd, Kp, Kd)
        L_ref = np.linalg.inv(J @ np.linalg.solve(M, J.T))
        a = ddxd + Kd @ (dxd - dx) + Kp @ (xd - x)
        tau_ref = J.T @ (L_ref @ (a - dJdq) + L_ref @ J @ np.linalg.solve(M, b + g))
        close(Lam, L_ref, 1e-8)
        close(tau, tau_ref, 1e-8)
