from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def E_zyx(chi: ArrayLike) -> NDArray[np.float64]:
    """omega = E(chi) chi_dot for ZYX Euler angles chi = (z, y, x).

    Args:
        chi: shape (3,)

    Returns:
        shape (3, 3)
    """
    # TODO
    raise NotImplementedError


def zyx_is_singular(chi: ArrayLike, tol: float = 1e-6) -> bool:
    """Args:
        chi: shape (3,)
    """
    # TODO
    raise NotImplementedError


def analytic_jacobian_zyx(J: NDArray[np.float64], chi: NDArray[np.float64]) -> NDArray[np.float64]:
    """[J_P; E^-1 J_R]; raise ValueError at a representation singularity.

    Args:
        J: shape (6, 6)
        chi: shape (3,)

    Returns:
        shape (6, 6)
    """
    # TODO
    raise NotImplementedError


SINGULAR_PITCHES = []  # TODO
