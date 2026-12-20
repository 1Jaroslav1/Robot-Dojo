from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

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


EPS = 1e-6   # regularisation eps * ||ddq||^2 on every level


def hqp_two_tasks(
    J1: NDArray[np.float64],
    b1: NDArray[np.float64],
    J2: NDArray[np.float64],
    b2: NDArray[np.float64],
    M: NDArray[np.float64],
    h: NDArray[np.float64],
    tau_min: NDArray[np.float64],
    tau_max: NDArray[np.float64],
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Hierarchical inverse dynamics with torque limits, solved as two QPs in ddq
    (tau = M ddq + h is substituted, so the limits become tau_min <= M ddq + h <= tau_max):
      level 1: min 1/2||J1 ddq - b1||^2 + EPS/2 ||ddq||^2   s.t. torque limits
      level 2: min 1/2||J2 ddq - b2||^2 + EPS/2 ||ddq||^2   s.t. torque limits,
               J1 ddq = J1 ddq1*   (keep what level 1 achieved)
    Return (ddq, tau).

    Args:
        J1: shape (N, 3), where N can be any size
        b1: shape (N,), where N can be any size
        J2: shape (2, 3)
        b2: shape (2,)
        M: shape (3, 3)
        h: shape (3,)
        tau_min: shape (3,)
        tau_max: shape (3,)

    Returns:
        ((3,), (3,))
    """
    # TODO: build H, f, A_in, b_in for each level and call qp_solve
    n = len(h)
    return np.zeros(n), np.asarray(h, float)
