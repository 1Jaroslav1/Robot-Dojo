import time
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
from itertools import combinations as _combinations


def qp_solve(H, f, A_eq=None, b_eq=None, A_in=None, b_in=None, tol=1e-9):
    H = np.asarray(H, float); f = np.asarray(f, float); n = len(f)
    A_eq = np.zeros((0, n)) if A_eq is None else np.atleast_2d(np.asarray(A_eq, float))
    b_eq = np.zeros(0) if b_eq is None else np.atleast_1d(np.asarray(b_eq, float))
    A_in = np.zeros((0, n)) if A_in is None else np.atleast_2d(np.asarray(A_in, float))
    b_in = np.zeros(0) if b_in is None else np.atleast_1d(np.asarray(b_in, float))
    p, m = len(b_eq), len(b_in)
    scale = 1.0 + np.max(np.abs(np.concatenate([f, b_eq, b_in, [0.0]])))
    for k in range(0, min(m, n) + 1):
        for W in _combinations(range(m), k):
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


EPS = 1e-6


def nullspace_two_tasks(J1, b1, J2, b2):
    J1 = np.asarray(J1, float); J2 = np.asarray(J2, float)
    P1 = np.linalg.pinv(J1); x1 = P1 @ b1
    N1 = np.eye(J1.shape[1]) - P1 @ J1
    return x1 + N1 @ np.linalg.pinv(J2 @ N1, 1e-10) @ (np.asarray(b2, float) - J2 @ x1)


def hqp_two_tasks(J1, b1, J2, b2, M, h, tau_min, tau_max):
    J1 = np.asarray(J1, float); J2 = np.asarray(J2, float); M = np.asarray(M, float); h = np.asarray(h, float)
    n = len(h)
    A_in = np.vstack([M, -M])
    b_in = np.concatenate([np.asarray(tau_max, float) - h, h - np.asarray(tau_min, float)])
    x1 = qp_solve(J1.T @ J1 + EPS * np.eye(n), -J1.T @ b1, A_in=A_in, b_in=b_in)
    x2 = qp_solve(J2.T @ J2 + EPS * np.eye(n), -J2.T @ b2, A_eq=J1, b_eq=J1 @ x1, A_in=A_in, b_in=b_in)
    return x2, M @ x2 + h


def _viol(tau, lo, hi):
    return float(max(0.0, np.max(tau - hi), np.max(lo - tau)))


def compare_methods(problems):
    out = {"ns_time": 0.0, "qp_time": 0.0, "ns_violation": 0.0, "qp_violation": 0.0, "ns_task1": 0.0, "qp_task1": 0.0}
    for p in problems:
        t0 = time.perf_counter()
        x = nullspace_two_tasks(p["J1"], p["b1"], p["J2"], p["b2"])
        tau = p["M"] @ x + p["h"]
        t1 = time.perf_counter()
        y, tau_q = hqp_two_tasks(p["J1"], p["b1"], p["J2"], p["b2"], p["M"], p["h"], p["tau_min"], p["tau_max"])
        t2 = time.perf_counter()
        out["ns_time"] += t1 - t0; out["qp_time"] += t2 - t1
        out["ns_violation"] = max(out["ns_violation"], _viol(tau, p["tau_min"], p["tau_max"]))
        out["qp_violation"] = max(out["qp_violation"], _viol(tau_q, p["tau_min"], p["tau_max"]))
        out["ns_task1"] = max(out["ns_task1"], float(np.linalg.norm(p["J1"] @ x - p["b1"])))
        out["qp_task1"] = max(out["qp_task1"], float(np.linalg.norm(p["J1"] @ y - p["b1"])))
    return out
