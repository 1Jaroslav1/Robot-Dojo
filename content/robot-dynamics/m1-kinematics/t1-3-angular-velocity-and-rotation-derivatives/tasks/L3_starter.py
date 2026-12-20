from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def E_zyx(chi: ArrayLike) -> NDArray[np.float64]:
    """3x3 matrix with omega_I = E_zyx(chi) @ chi_dot, chi = (z, y, x).

    Args:
        chi: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def euler_rates(chi: NDArray[np.float64], omega_I: NDArray[np.float64]) -> NDArray[np.float64]:
    """chi_dot such that E_zyx(chi) @ chi_dot = omega_I.

    Args:
        chi: shape (3,)
        omega_I: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError


def is_singular_zyx(chi: ArrayLike, tol: float = 1e-6) -> bool:
    """True when E_zyx(chi) loses rank.

    Args:
        chi: shape (3,)
    """
    return False
