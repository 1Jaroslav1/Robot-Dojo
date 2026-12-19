import numpy as np
from math import factorial


def _drow(t, k):
    """Row r with r @ c = k-th derivative of sum_j c_j t^j at t (degree 7)."""
    r = np.zeros(8)
    for j in range(k, 8):
        r[j] = factorial(j) / factorial(j - k) * t ** (j - k)
    return r


def min_snap(waypoints, durations):
    """Minimum-snap piecewise 7th-order polynomial through waypoints (n+1, d).
    Rest-to-rest (velocity, acceleration, jerk zero at both ends).
    Returns coefficients (n, 8, d): segment i is p(s) = sum_j C[i, j] s^j for s in [0, durations[i]]."""
    W = np.asarray(waypoints, float)
    if W.ndim == 1:
        W = W[:, None]
    Tn = np.asarray(durations, float)
    n, d = len(Tn), W.shape[1]
    A = np.zeros((8 * n, 8 * n)); b = np.zeros((8 * n, d)); r = 0
    for i in range(n):
        A[r, 8 * i:8 * i + 8] = _drow(0.0, 0); b[r] = W[i]; r += 1
        A[r, 8 * i:8 * i + 8] = _drow(Tn[i], 0); b[r] = W[i + 1]; r += 1
    for k in (1, 2, 3):
        A[r, 0:8] = _drow(0.0, k); r += 1
        A[r, 8 * (n - 1):8 * n] = _drow(Tn[-1], k); r += 1
    for i in range(n - 1):                      # C6 continuity: the optimality condition
        for k in range(1, 7):
            A[r, 8 * i:8 * i + 8] = _drow(Tn[i], k)
            A[r, 8 * (i + 1):8 * i + 16] = -_drow(0.0, k)
            r += 1
    C = np.linalg.solve(A, b)
    return C.reshape(n, 8, d)


def feedforward_thrust(coeffs, durations, t, m=1.0, g=9.81):
    """Differential flatness: thrust m * |a(t) + g e_z| along the flat trajectory (3D coeffs)."""
    C = np.asarray(coeffs, float); Tn = np.asarray(durations, float)
    i = int(np.searchsorted(np.cumsum(Tn), t, side="right"))
    i = min(i, len(Tn) - 1)
    s = t - (np.sum(Tn[:i]))
    a = _drow(s, 2) @ C[i]
    return float(m * np.linalg.norm(a + np.array([0.0, 0.0, g])))
