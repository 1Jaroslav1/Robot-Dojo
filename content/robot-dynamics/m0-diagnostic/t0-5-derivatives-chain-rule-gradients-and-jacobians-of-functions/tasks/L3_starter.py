import numpy as np


def fd_jacobian(f, x, h, method="central"):
    """Finite-difference Jacobian of f: R^n -> R^m at x, shape (m, n).
    method "forward": (f(x + h e_j) - f(x)) / h, using n + 1 calls of f.
    method "central": (f(x + h e_j) - f(x - h e_j)) / (2h), using 2n calls of f."""
    raise NotImplementedError


def fd_error_curve(f, jac, x, hs, method):
    """For every step h in hs: max |fd_jacobian(f, x, h, method) - jac(x)|. Returns an array like hs."""
    raise NotImplementedError


def fitted_slope(hs, errors):
    """Least-squares slope of log10(errors) against log10(hs)."""
    raise NotImplementedError


def best_step(f, jac, x, hs, method):
    """The h in hs with the smallest error."""
    raise NotImplementedError


def directional_check(f, grad, x, v, h=1e-5):
    """Hessian-free gradient check of a scalar f along direction v:
    relative difference between the central directional difference and grad(x) . v."""
    raise NotImplementedError
