from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def center_of_mass(masses: ArrayLike, positions: ArrayLike) -> NDArray[np.float64]:
    """masses: (N,), positions: (N, d). Return the centre of mass, shape (d,).
    Raise ValueError if the total mass is not positive.

    Args:
        masses: shape (N,), where N can be any size
        positions: shape (N, M), where N and M can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def total_momentum(
    masses: NDArray[np.float64],
    velocities: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Total linear momentum sum_i m_i v_i, shape (d,).

    Args:
        masses: shape (6,)
        velocities: shape (6, 3)

    Returns:
        shape (3,)
    """
    raise NotImplementedError


def com_velocity(
    masses: NDArray[np.float64],
    velocities: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Velocity of the centre of mass, shape (d,).

    Args:
        masses: shape (6,)
        velocities: shape (6, 3)

    Returns:
        shape (3,)
    """
    raise NotImplementedError
