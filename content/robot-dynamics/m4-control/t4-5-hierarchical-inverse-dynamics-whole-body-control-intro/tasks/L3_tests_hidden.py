import numpy as np

# ---------------------------------------------------------------------------
# GIVEN HELPER (you do not need to change it): a small active-set QP solver.
#   minimise 1/2 x^T H x + f^T x   s.t.  A_eq x = b_eq,  A_in x <= b_in
# H must be positive definite (add a small eps * I). It tries candidate active
# sets, smallest first, solves the KKT system of each, and returns the first
# point that is feasible with non-negative multipliers: for a strictly convex QP
# that point is the unique optimum. Exhaustive search, so keep it to roughly
# 12 inequalities or fewer (here: 2 n torque limits).
# ---------------------------------------------------------------------------
from itertools import combinations as _t45_comb


def _t45_qp(H, f, A_eq=None, b_eq=None, A_in=None, b_in=None, tol=1e-9):
    H = np.asarray(H, float); f = np.asarray(f, float); n = len(f)
    A_eq = np.zeros((0, n)) if A_eq is None else np.atleast_2d(np.asarray(A_eq, float))
    b_eq = np.zeros(0) if b_eq is None else np.atleast_1d(np.asarray(b_eq, float))
    A_in = np.zeros((0, n)) if A_in is None else np.atleast_2d(np.asarray(A_in, float))
    b_in = np.zeros(0) if b_in is None else np.atleast_1d(np.asarray(b_in, float))
    p, m = len(b_eq), len(b_in)
    scale = 1.0 + np.max(np.abs(np.concatenate([f, b_eq, b_in, [0.0]])))
    for k in range(0, min(m, n) + 1):
        for W in _t45_comb(range(m), k):
            W = list(W)
            A = np.vstack([A_eq, A_in[W]]); bb = np.concatenate([b_eq, b_in[W]])
            r = A.shape[0]
            K = np.block([[H, A.T], [A, np.zeros((r, r))]])
            rhs = np.concatenate([-f, bb])
            sol = np.linalg.lstsq(K, rhs, rcond=None)[0]
            if np.max(np.abs(K @ sol - rhs), initial=0.0) > 1e-8 * scale:
                continue                                  # inconsistent active set
            x, lam = sol[:n], sol[n + p:]
            if np.all(A_in @ x <= b_in + tol * scale) and np.all(lam >= -tol * scale):
                return x
    raise ValueError("qp_solve: infeasible problem")
# ---------------------------------------------------------------------------



def _t45l3_ref(J1, b1, J2, b2, M, h, lo, hi, eps=1e-6):
    n = len(h)
    A = np.vstack([M, -M]); bi = np.concatenate([hi - h, h - lo])
    x1 = _t45_qp(J1.T @ J1 + eps * np.eye(n), -J1.T @ b1, A_in=A, b_in=bi)
    x2 = _t45_qp(J2.T @ J2 + eps * np.eye(n), -J2.T @ b2, A_eq=J1, b_eq=J1 @ x1, A_in=A, b_in=bi)
    return x1, x2


def _t45l3_problem(seed):
    rng = np.random.default_rng(seed)
    A = rng.normal(size=(3, 3)); M = A @ A.T + 2 * np.eye(3)
    h = rng.normal(size=3) * 5
    J1 = rng.normal(size=(2, 3)); J2 = rng.normal(size=(2, 3))
    b1 = rng.normal(size=2) * 10; b2 = rng.normal(size=2) * 10
    return J1, b1, J2, b2, M, h


def test_loose_limits_equal_null_space_projection():
    J1, b1, J2, b2, M, h = _t45l3_problem(1)
    ddq, tau = hqp_two_tasks(J1, b1, J2, b2, M, h, -1e4 * np.ones(3), 1e4 * np.ones(3))
    P = np.linalg.pinv(J1); x1 = P @ b1; N = np.eye(3) - P @ J1
    ns = x1 + N @ np.linalg.pinv(J2 @ N, 1e-10) @ (b2 - J2 @ x1)
    close(ddq, ns, 1e-3)
    close(tau, M @ np.asarray(ddq) + h, 1e-8)


def test_active_torque_limits():
    global __viz__
    worst = []
    for seed in [2, 3, 4]:
        J1, b1, J2, b2, M, h = _t45l3_problem(seed)
        lim = 0.5 * np.max(np.abs(M @ np.linalg.pinv(J1) @ b1 + h))      # makes task 1 infeasible
        lo, hi = -lim * np.ones(3), lim * np.ones(3)
        ddq, tau = hqp_two_tasks(J1, b1, J2, b2, M, h, lo, hi)
        ddq = np.asarray(ddq, float); tau = np.asarray(tau, float)
        x1, x2 = _t45l3_ref(J1, b1, J2, b2, M, h, lo, hi)
        assert np.all(tau <= hi + 1e-6) and np.all(tau >= lo - 1e-6), f"torque limits violated: {tau} vs +-{lim:.3f}"
        close(tau, M @ ddq + h, 1e-6)
        r1 = np.linalg.norm(J1 @ ddq - b1); r1_ref = np.linalg.norm(J1 @ x1 - b1)
        assert r1 <= r1_ref + 1e-4, f"task 1 residual {r1:.4f} worse than the best feasible {r1_ref:.4f}"
        close(ddq, x2, 1e-4)
        worst.append(float(np.max(np.abs(tau)) / lim))
    __viz__ = {"problem": [2, 3, 4], "max_abs_tau_over_limit": worst}
