import numpy as np


def manipulability(J):
    J = np.asarray(J, float)
    return float(np.sqrt(max(np.linalg.det(J @ J.T), 0.0)))


def _jac_2r(q1, q2, l1, l2):
    s1, c1, s12, c12 = np.sin(q1), np.cos(q1), np.sin(q1 + q2), np.cos(q1 + q2)
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def manipulability_grid(l1, l2, n):
    q1s = np.linspace(-np.pi, np.pi, n)
    q2s = np.linspace(-np.pi, np.pi, n)
    W = np.array([[manipulability(_jac_2r(a, b, l1, l2)) for b in q2s] for a in q1s])
    return q1s, q2s, W


def singular_mask(W, rel_tol=1e-3):
    W = np.asarray(W, float)
    return W < rel_tol * W.max()
