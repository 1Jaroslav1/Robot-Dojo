from __future__ import annotations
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
    """Your L2 solution (paste it)."""
    # TODO
    return np.zeros(np.shape(J1)[1])


def hqp_two_tasks(J1, b1, J2, b2, M, h, tau_min, tau_max):
    """Your L3 solution (paste it). Returns (ddq, tau)."""
    # TODO
    return np.zeros(len(h)), np.asarray(h, float)


def compare_methods(problems: list) -> dict:
    """problems: list of dicts with keys J1, b1, J2, b2, M, h, tau_min, tau_max.
    Solve each one with both methods (null-space projection: tau = M ddq + h, NOT clipped;
    hierarchical QP) and return a dict:
      ns_time, qp_time            total wall time of each method [s] (time.perf_counter)
      ns_violation, qp_violation  max torque-limit violation over all problems [N m]
                                  (max of tau - tau_max and tau_min - tau, floored at 0)
      ns_task1, qp_task1          max task-1 residual ||J1 ddq - b1|| over all problems"""
    # TODO
    return {}
