from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def mixer(L: float, k: float, b: float) -> NDArray[np.float64]:
    """4x4 M with [T, tau_x, tau_y, tau_z] = M @ omega**2 (X configuration, see statement).

    Returns:
        shape (4, 4)
    """
    # TODO
    raise NotImplementedError("mixer")


def rotor_speeds(wrench: ArrayLike, L: float, k: float, b: float) -> NDArray[np.float64]:
    """Rotor speeds (rad/s, non-negative) that produce the wrench.

    Args:
        wrench: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO: solve for omega**2, then take the square root
    raise NotImplementedError("rotor_speeds")
