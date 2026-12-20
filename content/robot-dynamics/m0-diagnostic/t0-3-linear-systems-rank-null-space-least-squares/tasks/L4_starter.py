from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def pinv_svd(A: NDArray[np.float64], rtol: float = 1e-10) -> NDArray[np.float64]:
    """Pseudo-inverse from np.linalg.svd: invert only singular values sigma_i > rtol * sigma_max,
    treat the rest as zero. np.linalg.pinv and lstsq are not allowed.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def min_norm_solution(A: ArrayLike, b: ArrayLike, rtol: float = 1e-10) -> NDArray[np.float64]:
    """x = A^+ b: the shortest x that minimises ||A x - b||.

    Args:
        A: shape (N, M), where N and M can be any size
        b: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def null_projector(A: NDArray[np.float64], rtol: float = 1e-10) -> NDArray[np.float64]:
    """P = I - A^+ A, the orthogonal projector onto the null space of A.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def closest_solution(
    A: ArrayLike,
    b: ArrayLike,
    x_pref: ArrayLike,
    rtol: float = 1e-10,
) -> NDArray[np.float64]:
    """Among all x with A x = b, the one closest to x_pref: x = A^+ b + (I - A^+ A) x_pref.

    Args:
        A: shape (N, M), where N and M can be any size
        b: shape (N,), where N can be any size
        x_pref: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def weighted_secondary(
    A: NDArray[np.float64],
    b: NDArray[np.float64],
    c: NDArray[np.float64],
    w: NDArray[np.float64],
    rtol: float = 1e-10,
) -> NDArray[np.float64]:
    """Minimise sum_i w_i (x_i - c_i)^2 (all w_i > 0) subject to A x = b.
    Write x = x0 + Z y with x0 = A^+ b and Z an orthonormal null-space basis (from the SVD) and
    solve the small problem in y.

    Args:
        A: shape (N, M), where N and M can be any size
        b: shape (N,), where N can be any size
        c: shape (N,), where N can be any size
        w: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError
