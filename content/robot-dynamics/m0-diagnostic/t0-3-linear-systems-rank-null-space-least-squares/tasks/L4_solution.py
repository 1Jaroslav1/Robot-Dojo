import numpy as np


def _svd_rank(A, rtol):
    U, s, Vt = np.linalg.svd(np.asarray(A, float), full_matrices=True)
    r = int(np.sum(s > rtol * s[0])) if s.size and s[0] > 0 else 0
    return U, s, Vt, r


def pinv_svd(A, rtol=1e-10):
    U, s, Vt, r = _svd_rank(A, rtol)
    return (Vt[:r].T / s[:r]) @ U[:, :r].T


def min_norm_solution(A, b, rtol=1e-10):
    return pinv_svd(A, rtol) @ np.asarray(b, float)


def null_projector(A, rtol=1e-10):
    A = np.asarray(A, float)
    return np.eye(A.shape[1]) - pinv_svd(A, rtol) @ A


def closest_solution(A, b, x_pref, rtol=1e-10):
    return min_norm_solution(A, b, rtol) + null_projector(A, rtol) @ np.asarray(x_pref, float)


def weighted_secondary(A, b, c, w, rtol=1e-10):
    A = np.asarray(A, float)
    c = np.asarray(c, float)
    W = np.diag(np.asarray(w, float))
    _, _, Vt, r = _svd_rank(A, rtol)
    Z = Vt[r:].T
    x0 = min_norm_solution(A, b, rtol)
    if Z.shape[1] == 0:
        return x0
    y = np.linalg.solve(Z.T @ W @ Z, Z.T @ W @ (c - x0))
    return x0 + Z @ y
