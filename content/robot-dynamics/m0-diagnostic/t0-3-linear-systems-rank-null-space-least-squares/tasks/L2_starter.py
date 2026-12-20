from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def design_matrix(x: ArrayLike) -> NDArray[np.float64]:
    """Columns [x, 1] for the model y = a x + b, shape (N, 2).

    Args:
        x: shape (3,)

    Returns:
        shape (3, 2)
    """
    raise NotImplementedError


def fit_normal(x: NDArray[np.float64], y: NDArray[np.float64]) -> NDArray[np.float64]:
    """(a, b) from the normal equations A^T A p = A^T y (np.linalg.solve). Raise ValueError if A^T A is singular.

    Args:
        x: shape (N,), where N can be any size
        y: shape (N,), where N can be any size

    Returns:
        shape (2,)
    """
    raise NotImplementedError


def fit_lstsq(x: NDArray[np.float64], y: NDArray[np.float64]) -> NDArray[np.float64]:
    """(a, b) from np.linalg.lstsq.

    Args:
        x: shape (N,), where N can be any size
        y: shape (N,), where N can be any size

    Returns:
        shape (2,)
    """
    raise NotImplementedError


def fit_pinv(x: NDArray[np.float64], y: NDArray[np.float64]) -> NDArray[np.float64]:
    """(a, b) = pinv(A) @ y. For a rank-deficient A this is the minimum-norm solution.

    Args:
        x: shape (N,), where N can be any size
        y: shape (N,), where N can be any size

    Returns:
        shape (2,)
    """
    raise NotImplementedError


def fit_weighted(
    x: NDArray[np.float64],
    y: NDArray[np.float64],
    w: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Weighted least squares: minimise sum_i w_i (a x_i + b - y_i)^2 with w_i >= 0.

    Args:
        x: shape (N,), where N can be any size
        y: shape (N,), where N can be any size
        w: shape (N,), where N can be any size

    Returns:
        shape (2,)
    """
    raise NotImplementedError


def residual(
    x: NDArray[np.float64],
    y: NDArray[np.float64],
    p: NDArray[np.float64],
) -> NDArray[np.float64]:
    """r = y - A p for p = (a, b).

    Args:
        x: shape (N,), where N can be any size
        y: shape (N,), where N can be any size
        p: shape (2,)

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError
