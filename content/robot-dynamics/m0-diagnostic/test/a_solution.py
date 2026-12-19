import numpy as np


def null_space(A, tol=None):
    A = np.atleast_2d(np.asarray(A, dtype=float))
    m, n = A.shape
    U, s, Vt = np.linalg.svd(A, full_matrices=True)
    if tol is None:
        tol = max(m, n) * np.finfo(float).eps * (s[0] if s.size else 0.0)
    r = int(np.sum(s > tol))
    return Vt[r:].T.copy()


def jacobian_3r(q, L):
    q, L = np.asarray(q, float), np.asarray(L, float)
    phi = np.cumsum(q)                      # absolute link angles
    # column i: sum over links k >= i of L_k (-sin phi_k, cos phi_k)
    tx, ty = -L * np.sin(phi), L * np.cos(phi)
    Jx = np.cumsum(tx[::-1])[::-1]
    Jy = np.cumsum(ty[::-1])[::-1]
    return np.vstack([Jx, Jy])


def self_motion(q, L, tol=None):
    return null_space(jacobian_3r(q, L), tol)
