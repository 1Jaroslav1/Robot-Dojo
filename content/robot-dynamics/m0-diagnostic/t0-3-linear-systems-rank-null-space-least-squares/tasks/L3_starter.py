from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def vander(x: ArrayLike, deg: int) -> NDArray[np.float64]:
    """Columns 1, x, x^2, ..., x^deg, shape (N, deg + 1).

    Args:
        x: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def householder_qr(A: NDArray[np.float64]) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Thin QR of an (m, n) matrix (m >= n) with Householder reflections.
    Return Q (m, n) with orthonormal columns and upper-triangular R (n, n).
    np.linalg.qr, lstsq, svd and pinv are not allowed.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        ((N, M), (N, M))
    """
    raise NotImplementedError


def back_substitution(R: ArrayLike, c: ArrayLike) -> NDArray[np.float64]:
    """Solve R x = c for upper-triangular R, from the last row up.

    Args:
        R: shape (N, M), where N and M can be any size
        c: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def solve_qr(A: NDArray[np.float64], b: NDArray[np.float64]) -> NDArray[np.float64]:
    """Least squares through QR: R x = Q^T b.

    Args:
        A: shape (N, 5), where N can be any size
        b: shape (N,), where N can be any size

    Returns:
        shape (5,)
    """
    raise NotImplementedError


def solve_normal(A, b):
    """Least squares through the normal equations A^T A x = A^T b."""
    raise NotImplementedError


def study(n_points: int = 50, deg: int = 10) -> dict:
    """x = linspace(0, 1, n_points), A = vander(x, deg), c_true = ones(deg + 1), b = A @ c_true.
    Return a dict with keys kappa_A, kappa_AtA (np.linalg.cond), err_normal, err_qr
    (||c - c_true|| / ||c_true||), digits_normal, digits_qr (digits lost = log10(err / eps))."""
    raise NotImplementedError
