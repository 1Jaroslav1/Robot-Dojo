from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def rot_x(phi: float) -> NDArray[np.float64]:
    """3x3 rotation about x by phi (radians).

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError("build the matrix with cos(phi) and sin(phi)")


def rot_y(theta: float) -> NDArray[np.float64]:
    """3x3 rotation about y by theta (radians). Watch the sign of the sin terms.

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def rot_z(psi: float) -> NDArray[np.float64]:
    """3x3 rotation about z by psi (radians).

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError
