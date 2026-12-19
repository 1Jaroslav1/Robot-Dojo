import numpy as np


def random_rotations(n, rng):
    M = rng.standard_normal((n, 3, 3))
    Q, R = np.linalg.qr(M)
    s = np.sign(np.diagonal(R, axis1=-2, axis2=-1))      # (n, 3)
    s[s == 0] = 1.0
    Q = Q * s[:, None, :]                                 # scale columns
    d = np.linalg.det(Q)                                  # (n,)
    Q[:, :, 2] *= np.where(d < 0, -1.0, 1.0)[:, None]
    return Q


def apply_batch(C, v):
    return np.einsum("nij,nj->ni", C, v)


def orthogonality_errors(C):
    E = np.einsum("nki,nkj->nij", C, C) - np.eye(3)
    return np.max(np.abs(E), axis=(-2, -1))


def are_rotations(C, tol=1e-9):
    return (orthogonality_errors(C) <= tol) & (np.linalg.det(C) > 0)


def solve_batch(A, b):
    return np.linalg.solve(A, np.asarray(b)[..., None])[..., 0]
