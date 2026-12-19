import numpy as np


def _check(A):
    A = np.array(A, dtype=float)
    if A.ndim != 2 or A.shape[0] < A.shape[1]:
        raise ValueError("need an (m, n) matrix with m >= n")
    return A


def cgs_qr(A):
    A = _check(A)
    m, n = A.shape
    Q = np.zeros((m, n))
    R = np.zeros((n, n))
    for j in range(n):
        R[:j, j] = Q[:, :j].T @ A[:, j]          # all projections use the ORIGINAL column
        v = A[:, j] - Q[:, :j] @ R[:j, j]
        R[j, j] = np.linalg.norm(v)
        if R[j, j] <= 1e-14 * max(np.linalg.norm(A[:, j]), np.finfo(float).tiny):
            raise ValueError(f"column {j} is linearly dependent on the previous ones")
        Q[:, j] = v / R[j, j]
    return Q, R


def mgs_qr(A):
    A = _check(A)
    m, n = A.shape
    V = A.copy()
    Q = np.zeros((m, n))
    R = np.zeros((n, n))
    for j in range(n):
        R[j, j] = np.linalg.norm(V[:, j])
        if R[j, j] <= 1e-14 * max(np.linalg.norm(A[:, j]), np.finfo(float).tiny):
            raise ValueError(f"column {j} is linearly dependent on the previous ones")
        Q[:, j] = V[:, j] / R[j, j]
        R[j, j + 1:] = Q[:, j] @ V[:, j + 1:]   # project the UPDATED remaining columns
        V[:, j + 1:] -= np.outer(Q[:, j], R[j, j + 1:])
    return Q, R


def orthogonality_loss(Q):
    Q = np.asarray(Q, float)
    return float(np.linalg.norm(Q.T @ Q - np.eye(Q.shape[1])))


def loss_study(kappas, m=40, n=10, seed=0):
    rng = np.random.default_rng(seed)
    out = []
    for k in kappas:
        U = np.linalg.qr(rng.normal(size=(m, n)))[0]
        V = np.linalg.qr(rng.normal(size=(n, n)))[0]
        A = U @ np.diag(np.logspace(0, -np.log10(k), n)) @ V.T
        out.append((float(k), orthogonality_loss(cgs_qr(A)[0]), orthogonality_loss(mgs_qr(A)[0])))
    return out
