from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def velocity_ellipsoid(J: NDArray[np.float64]) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Args:
        J: shape (2, N), where N can be any size

    Returns:
        ((2,), (2, 2))
    """
    # TODO: SVD of J
    return np.ones(2), np.eye(2)


def force_ellipsoid(J: NDArray[np.float64]) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Args:
        J: shape (2, N), where N can be any size

    Returns:
        ((2,), (2, 2))
    """
    # TODO: same axes, reciprocal radii, sorted descending
    return np.ones(2), np.eye(2)
