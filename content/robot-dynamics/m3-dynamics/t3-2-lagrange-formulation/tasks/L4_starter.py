from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def mass_matrix(table: list, q: ArrayLike) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    n = len(table)
    # TODO: forward kinematics, COM Jacobians, sum of J^T m J + Jw^T R I R^T Jw
    return np.eye(n)


def gravity_vector(table: list, q: ArrayLike, gvec: ArrayLike) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        gvec: shape (3,)

    Returns:
        shape (N,), where N can be any size
    """
    return np.zeros(len(table))  # TODO


def coriolis_vector(
    table: list,
    q: NDArray[np.float64],
    qd: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        qd: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    return np.zeros(len(table))  # TODO
