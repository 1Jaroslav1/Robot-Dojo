from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def euler_zyx_to_rotmat(chi: ArrayLike) -> NDArray[np.float64]:
    """chi = (z, y, x) in radians. Return Rz(z) @ Ry(y) @ Rx(x).

    Args:
        chi: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def quat_to_rotmat(q: ArrayLike) -> NDArray[np.float64]:
    """q = (w, x, y, z), unit, Hamilton. Return the 3x3 rotation matrix.

    Args:
        q: shape (4,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def rotmat_to_quat(C: NDArray[np.float64]) -> NDArray[np.float64]:
    """Return the unit quaternion (w, x, y, z) of C with w >= 0.

    Args:
        C: shape (3, 3)

    Returns:
        shape (4,)
    """
    raise NotImplementedError
