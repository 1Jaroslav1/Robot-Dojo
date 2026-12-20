from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import NDArray


def fd_jacobian(
    f: Callable,
    x: NDArray[np.float64],
    h: float,
    method: str = "central",
) -> NDArray[np.float64]:
    """Finite-difference Jacobian of f: R^n -> R^m at x, shape (m, n).
    method "forward": (f(x + h e_j) - f(x)) / h, using n + 1 calls of f.
    method "central": (f(x + h e_j) - f(x - h e_j)) / (2h), using 2n calls of f.

    Args:
        x: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def fd_error_curve(
    f: Callable,
    jac: Callable,
    x: NDArray[np.float64],
    hs: NDArray[np.float64],
    method: str,
) -> NDArray[np.float64]:
    """For every step h in hs: max |fd_jacobian(f, x, h, method) - jac(x)|. Returns an array like hs.

    Args:
        x: shape (2,)
        hs: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def fitted_slope(hs: NDArray[np.float64], errors: NDArray[np.float64]) -> float:
    """Least-squares slope of log10(errors) against log10(hs).

    Args:
        hs: shape (9,)
        errors: shape (9,)
    """
    raise NotImplementedError


def best_step(
    f: Callable,
    jac: Callable,
    x: NDArray[np.float64],
    hs: NDArray[np.float64],
    method: str,
) -> float:
    """The h in hs with the smallest error.

    Args:
        x: shape (2,)
        hs: shape (N,), where N can be any size
    """
    raise NotImplementedError


def directional_check(
    f: Callable,
    grad: Callable,
    x: NDArray[np.float64],
    v: NDArray[np.float64],
    h: float = 1e-5,
) -> float:
    """Hessian-free gradient check of a scalar f along direction v:
    relative difference between the central directional difference and grad(x) . v.

    Args:
        x: shape (N,), where N can be any size
        v: shape (N,), where N can be any size
    """
    raise NotImplementedError
