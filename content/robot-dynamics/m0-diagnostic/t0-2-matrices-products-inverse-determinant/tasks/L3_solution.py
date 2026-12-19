import numpy as np
from math import comb


def gauss_jordan(A):
    A = np.array(A, dtype=float)
    n = A.shape[0]
    if A.shape != (n, n):
        raise ValueError("square matrix expected")
    tol = n * np.finfo(float).eps * (np.max(np.abs(A)) if A.size else 0.0)
    M = np.hstack([A, np.eye(n)])
    det = 1.0
    for k in range(n):
        p = k + int(np.argmax(np.abs(M[k:, k])))
        if abs(M[p, k]) <= tol:
            return 0.0, None
        if p != k:
            M[[k, p]] = M[[p, k]]
            det = -det
        det *= M[k, k]
        M[k] /= M[k, k]
        for i in range(n):
            if i != k:
                M[i] -= M[i, k] * M[k]
    return float(det), M[:, n:]


def hilbert(n):
    i = np.arange(n)
    return 1.0 / (i[:, None] + i[None, :] + 1.0)


def hilbert_inverse_exact(n):
    X = [[(-1) ** (i + j) * (i + j - 1) * comb(n + i - 1, n - j) * comb(n + j - 1, n - i) * comb(i + j - 2, i - 1) ** 2
          for j in range(1, n + 1)] for i in range(1, n + 1)]
    return np.array(X, dtype=float)


def hilbert_study(ns):
    out = []
    for n in ns:
        H = hilbert(n)
        E = hilbert_inverse_exact(n)
        _, X = gauss_jordan(H)
        out.append((int(n), float(np.linalg.cond(H, 2)), float(np.linalg.norm(X - E) / np.linalg.norm(E))))
    return out
