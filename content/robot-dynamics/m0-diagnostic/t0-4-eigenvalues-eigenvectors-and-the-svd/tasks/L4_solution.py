import numpy as np


def low_rank(A, k):
    A = np.asarray(A, float)
    if k <= 0:
        return np.zeros_like(A)
    U, s, Vt = np.linalg.svd(A, full_matrices=False)
    return (U[:, :k] * s[:k]) @ Vt[:k]


def error_curve(A):
    A = np.asarray(A, float)
    U, s, Vt = np.linalg.svd(A, full_matrices=False)
    n2, nF = s[0], np.linalg.norm(A)
    ks = np.arange(len(s) + 1)
    rel2, relF = [], []
    for k in ks:
        R = A - (U[:, :k] * s[:k]) @ Vt[:k]
        rel2.append(np.linalg.norm(R, 2) / n2)
        relF.append(np.linalg.norm(R) / nF)
    return ks, np.array(rel2), np.array(relF)


def smallest_rank(A, max_rel_err):
    s = np.linalg.svd(np.asarray(A, float), compute_uv=False)
    tail = np.append(s[1:], 0.0) / s[0]        # tail[k-1] = sigma_{k+1} / sigma_1 = error of A_k
    if 1.0 <= max_rel_err:
        return 0
    for k in range(1, len(s) + 1):
        if tail[k - 1] <= max_rel_err:
            return k
    return len(s)


def storage_ratio(m, n, k):
    return k * (m + n + 1) / (m * n)


def condition_number(A):
    s = np.linalg.svd(np.asarray(A, float), compute_uv=False)
    return np.inf if s[-1] == 0 else float(s[0] / s[-1])


def randomized_low_rank(A, k, p=5, q=2, seed=0):
    A = np.asarray(A, float)
    rng = np.random.default_rng(seed)
    Y = A @ rng.normal(size=(A.shape[1], k + p))
    Q = np.linalg.qr(Y)[0]
    for _ in range(q):
        Z = np.linalg.qr(A.T @ Q)[0]
        Q = np.linalg.qr(A @ Z)[0]
    B = Q.T @ A
    Ub, s, Vt = np.linalg.svd(B, full_matrices=False)
    return (Q @ Ub[:, :k] * s[:k]) @ Vt[:k]
