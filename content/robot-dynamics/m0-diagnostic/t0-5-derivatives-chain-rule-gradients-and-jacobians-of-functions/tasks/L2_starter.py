from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import NDArray


def polar_to_cartesian(p):
    """p = (r, phi) -> (x, y) = (r cos phi, r sin phi)."""
    r, phi = p
    return np.array([r * np.cos(phi), r * np.sin(phi)])


def jac_polar(r: float, phi: float) -> NDArray[np.float64]:
    """Analytic 2x2 Jacobian d(x, y)/d(r, phi), written by hand.

    Returns:
        shape (2, 2)
    """
    raise NotImplementedError


def central_diff_jacobian(
    f: Callable,
    x: NDArray[np.float64],
    h: float = 1e-6,
) -> NDArray[np.float64]:
    """Jacobian of f: R^n -> R^m at x by central differences, shape (m, n).

    Args:
        x: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError
