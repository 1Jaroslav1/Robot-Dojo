import numpy as np


def vander(x, deg):
    """Columns 1, x, x^2, ..., x^deg, shape (N, deg + 1)."""
    raise NotImplementedError


def householder_qr(A):
    """Thin QR of an (m, n) matrix (m >= n) with Householder reflections.
    Return Q (m, n) with orthonormal columns and upper-triangular R (n, n).
    np.linalg.qr, lstsq, svd and pinv are not allowed."""
    raise NotImplementedError


def back_substitution(R, c):
    """Solve R x = c for upper-triangular R, from the last row up."""
    raise NotImplementedError


def solve_qr(A, b):
    """Least squares through QR: R x = Q^T b."""
    raise NotImplementedError


def solve_normal(A, b):
    """Least squares through the normal equations A^T A x = A^T b."""
    raise NotImplementedError


def study(n_points=50, deg=10):
    """x = linspace(0, 1, n_points), A = vander(x, deg), c_true = ones(deg + 1), b = A @ c_true.
    Return a dict with keys kappa_A, kappa_AtA (np.linalg.cond), err_normal, err_qr
    (||c - c_true|| / ||c_true||), digits_normal, digits_qr (digits lost = log10(err / eps))."""
    raise NotImplementedError
