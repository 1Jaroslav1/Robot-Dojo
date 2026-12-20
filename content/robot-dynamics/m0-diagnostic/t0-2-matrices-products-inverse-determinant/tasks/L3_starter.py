from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def gauss_jordan(A: ArrayLike) -> tuple[float, NDArray[np.float64] | None]:
    """Gauss-Jordan elimination with partial pivoting on [A | I].

    Return (det, inv). Track the determinant as the product of the pivots, with a sign flip per row swap.
    If a pivot satisfies |pivot| <= n * eps * max|A| (eps = np.finfo(float).eps), A is numerically
    singular: return (0.0, None). np.linalg.inv, det and solve are not allowed.

    Args:
        A: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def hilbert(n: int) -> NDArray[np.float64]:
    """H[i, j] = 1 / (i + j + 1) for i, j = 0 .. n-1.

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def hilbert_inverse_exact(n: int) -> NDArray[np.float64]:
    """Exact inverse of the n x n Hilbert matrix from the integer formula in the statement.

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def hilbert_study(ns: ArrayLike) -> ArrayLike:
    """For each n in ns return (n, kappa, rel_err): kappa = 2-norm condition number of hilbert(n),
    rel_err = ||X - H^-1||_F / ||H^-1||_F with X from gauss_jordan and H^-1 the exact inverse.

    Args:
        ns: shape (5,)

    Returns:
        shape (5, 3)
    """
    raise NotImplementedError
