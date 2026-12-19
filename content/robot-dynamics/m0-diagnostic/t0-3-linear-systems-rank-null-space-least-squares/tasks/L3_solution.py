import numpy as np


def vander(x, deg):
    x = np.asarray(x, float)
    return x[:, None] ** np.arange(deg + 1)[None, :]


def householder_qr(A):
    A = np.array(A, dtype=float)
    m, n = A.shape
    if m < n:
        raise ValueError("need m >= n")
    R = A.copy()
    Q = np.eye(m)
    for k in range(n):
        x = R[k:, k]
        nx = np.linalg.norm(x)
        if nx == 0:
            continue
        v = x.copy()
        v[0] += np.copysign(nx, x[0]) if x[0] != 0 else nx   # sign choice avoids cancellation
        v /= np.linalg.norm(v)
        R[k:, k:] -= 2.0 * np.outer(v, v @ R[k:, k:])
        Q[:, k:] -= 2.0 * np.outer(Q[:, k:] @ v, v)
    return Q[:, :n], np.triu(R[:n, :n])


def back_substitution(R, c):
    R = np.asarray(R, float)
    c = np.asarray(c, float)
    n = R.shape[0]
    x = np.zeros(n)
    for i in range(n - 1, -1, -1):
        x[i] = (c[i] - R[i, i + 1:] @ x[i + 1:]) / R[i, i]
    return x


def solve_qr(A, b):
    Q, R = householder_qr(A)
    return back_substitution(R, Q.T @ np.asarray(b, float))


def solve_normal(A, b):
    A = np.asarray(A, float)
    return np.linalg.solve(A.T @ A, A.T @ np.asarray(b, float))


def study(n_points=50, deg=10):
    x = np.linspace(0.0, 1.0, n_points)
    A = vander(x, deg)
    c = np.ones(deg + 1)
    b = A @ c
    eps = np.finfo(float).eps
    en = np.linalg.norm(solve_normal(A, b) - c) / np.linalg.norm(c)
    eq = np.linalg.norm(solve_qr(A, b) - c) / np.linalg.norm(c)
    return {"kappa_A": float(np.linalg.cond(A)), "kappa_AtA": float(np.linalg.cond(A.T @ A)),
            "err_normal": float(en), "err_qr": float(eq),
            "digits_normal": float(np.log10(en / eps)), "digits_qr": float(np.log10(eq / eps))}
