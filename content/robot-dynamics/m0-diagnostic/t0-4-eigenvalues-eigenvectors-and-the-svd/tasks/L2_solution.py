import numpy as np


def power_iteration(A, tol=1e-10, max_iter=10000, seed=0):
    A = np.asarray(A, float)
    n = A.shape[0]
    v = np.random.default_rng(seed).normal(size=n)
    v /= np.linalg.norm(v)
    for it in range(1, max_iter + 1):
        w = A @ v
        nw = np.linalg.norm(w)
        if nw == 0.0:
            return 0.0, v, it              # A v = 0: lambda = 0 is an eigenvalue of v
        lam = float(v @ w)
        if np.linalg.norm(w - lam * v) <= tol * max(1.0, abs(lam)):
            return lam, v, it
        v = w / nw
    raise RuntimeError("power iteration did not converge (is |lambda_1| = |lambda_2|?)")


def top_k_eigs(A, k, tol=1e-10, max_iter=10000, seed=0):
    B = np.array(A, dtype=float)
    lams, vecs = [], []
    for i in range(k):
        lam, v, _ = power_iteration(B, tol, max_iter, seed + i)
        lams.append(lam)
        vecs.append(v)
        B = B - lam * np.outer(v, v)
    return np.array(lams), np.column_stack(vecs)


def sigma_max(J, tol=1e-12, max_iter=10000, seed=0):
    J = np.asarray(J, float)
    lam, _, _ = power_iteration(J.T @ J, tol, max_iter, seed)
    return float(np.sqrt(max(lam, 0.0)))
