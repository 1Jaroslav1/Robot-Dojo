import numpy as np


def rref(A, tol=None):
    R = np.array(A, dtype=float)
    if R.ndim != 2:
        raise ValueError("2-D matrix expected")
    m, n = R.shape
    if tol is None:
        tol = max(m, n) * np.finfo(float).eps * (np.max(np.abs(R)) if R.size else 0.0)
    pivots = []
    row = 0
    for col in range(n):
        if row == m:
            break
        p = row + int(np.argmax(np.abs(R[row:, col])))
        if abs(R[p, col]) <= tol:
            R[row:, col] = 0.0
            continue
        R[[row, p]] = R[[p, row]]
        R[row] /= R[row, col]
        for i in range(m):
            if i != row:
                R[i] -= R[i, col] * R[row]
        pivots.append(col)
        row += 1
    return R, pivots


def rank(A, tol=None):
    return len(rref(A, tol)[1])


def null_space_basis(A, tol=None):
    R, piv = rref(A, tol)
    n = R.shape[1]
    free = [j for j in range(n) if j not in piv]
    N = np.zeros((n, len(free)))
    for k, f in enumerate(free):
        N[f, k] = 1.0
        for i, p in enumerate(piv):
            N[p, k] = -R[i, f]
    return N


def column_space_basis(A, tol=None):
    A = np.asarray(A, float)
    return A[:, rref(A, tol)[1]]
