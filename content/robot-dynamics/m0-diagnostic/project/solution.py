import numpy as np


def skew(w):
    w = np.asarray(w, dtype=float)
    z = np.zeros(w.shape[:-1])
    x, y, zc = w[..., 0], w[..., 1], w[..., 2]
    return np.stack([np.stack([z, -zc, y], -1),
                     np.stack([zc, z, -x], -1),
                     np.stack([-y, x, z], -1)], -2)


def unskew(S):
    S = np.asarray(S, dtype=float)
    A = 0.5 * (S - np.swapaxes(S, -1, -2))
    return np.stack([A[..., 2, 1], A[..., 0, 2], A[..., 1, 0]], -1)


def is_rotation(C, tol=1e-9):
    C = np.asarray(C, dtype=float)
    if C.shape != (3, 3) or not np.all(np.isfinite(C)):
        return False
    return bool(np.max(np.abs(C.T @ C - np.eye(3))) <= tol and np.linalg.det(C) > 0)


def _svals(A):
    return np.linalg.svd(np.atleast_2d(np.asarray(A, dtype=float)), compute_uv=False)


def _default_tol(A, s):
    m, n = np.atleast_2d(A).shape
    return max(m, n) * np.finfo(float).eps * (s[0] if s.size else 0.0)


def rank(A, tol=None):
    s = _svals(A)
    tol = _default_tol(A, s) if tol is None else tol
    return int(np.sum(s > tol))


def null_space(A, tol=None):
    A = np.atleast_2d(np.asarray(A, dtype=float))
    U, s, Vt = np.linalg.svd(A, full_matrices=True)
    tol = _default_tol(A, s) if tol is None else tol
    r = int(np.sum(s > tol))
    return Vt[r:].T.copy()


def condition_number(A):
    s = _svals(A)
    return float(np.inf) if s[-1] == 0 else float(s[0] / s[-1])


def lstsq_fit(A, b, tol=None):
    A = np.atleast_2d(np.asarray(A, dtype=float))
    U, s, Vt = np.linalg.svd(A, full_matrices=False)
    tol = _default_tol(A, s) if tol is None else tol
    keep = s > tol
    inv = np.where(keep, 1.0 / np.where(keep, s, 1.0), 0.0)   # 1/sigma for kept values, 0 otherwise
    c = U.T @ np.asarray(b, dtype=float)
    c = inv[:, None] * c if c.ndim > 1 else inv * c
    return Vt.T @ c


def integrate(f, x0, t, method="rk4"):
    if method not in ("euler", "rk4"):
        raise ValueError(f"unknown method {method!r}")
    t = np.asarray(t, dtype=float)
    x = np.zeros((t.size, np.size(x0)))
    x[0] = x0
    for k in range(t.size - 1):
        tk, xk, h = t[k], x[k], t[k + 1] - t[k]
        if method == "euler":
            x[k + 1] = xk + h * np.asarray(f(tk, xk))
        else:
            k1 = np.asarray(f(tk, xk))
            k2 = np.asarray(f(tk + h / 2, xk + h / 2 * k1))
            k3 = np.asarray(f(tk + h / 2, xk + h / 2 * k2))
            k4 = np.asarray(f(tk + h, xk + h * k3))
            x[k + 1] = xk + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return x
