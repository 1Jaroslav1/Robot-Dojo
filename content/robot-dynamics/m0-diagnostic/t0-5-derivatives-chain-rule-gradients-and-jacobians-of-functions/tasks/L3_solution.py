import numpy as np


def fd_jacobian(f, x, h, method="central"):
    """Finite-difference Jacobian of f: R^n -> R^m at x, shape (m, n)."""
    x = np.asarray(x, dtype=float)
    n = x.size
    if method == "forward":
        f0 = np.atleast_1d(np.asarray(f(x), float))
        cols = []
        for j in range(n):
            e = np.zeros(n)
            e[j] = h
            cols.append((np.atleast_1d(np.asarray(f(x + e), float)) - f0) / h)
    elif method == "central":
        cols = []
        for j in range(n):
            e = np.zeros(n)
            e[j] = h
            fp = np.atleast_1d(np.asarray(f(x + e), float))
            fm = np.atleast_1d(np.asarray(f(x - e), float))
            cols.append((fp - fm) / (2 * h))
    else:
        raise ValueError(f"unknown method {method!r}")
    return np.column_stack(cols)


def fd_error_curve(f, jac, x, hs, method):
    """For every step h in hs: max |fd_jacobian(f, x, h, method) - jac(x)|."""
    J = np.asarray(jac(x), float)
    return np.array([np.max(np.abs(fd_jacobian(f, x, h, method) - J)) for h in hs])


def fitted_slope(hs, errors):
    """Least-squares slope of log10(errors) against log10(hs)."""
    lx, ly = np.log10(np.asarray(hs, float)), np.log10(np.asarray(errors, float))
    A = np.column_stack([lx, np.ones_like(lx)])
    return float(np.linalg.lstsq(A, ly, rcond=None)[0][0])


def best_step(f, jac, x, hs, method):
    """The h in hs with the smallest error."""
    hs = np.asarray(hs, float)
    return float(hs[np.argmin(fd_error_curve(f, jac, x, hs, method))])


def directional_check(f, grad, x, v, h=1e-5):
    """Hessian-free gradient check of a scalar f along direction v."""
    x, v = np.asarray(x, float), np.asarray(v, float)
    num = (float(f(x + h * v)) - float(f(x - h * v))) / (2 * h)
    ana = float(np.dot(np.asarray(grad(x), float), v))
    return abs(num - ana) / max(abs(num), abs(ana), 1e-300)
