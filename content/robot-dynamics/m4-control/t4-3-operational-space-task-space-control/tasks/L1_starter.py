from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def task_inertia(J: NDArray[np.float64], M: NDArray[np.float64]) -> NDArray[np.float64]:
    """Operational-space (task-space) inertia Lambda = (J M^-1 J^T)^-1.

    Args:
        J: shape (N, M), where N and M can be any size
        M: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    return np.zeros((np.shape(J)[0], np.shape(J)[0]))


def dyn_consistent_inverse(J: NDArray[np.float64], M: NDArray[np.float64]) -> NDArray[np.float64]:
    """Dynamically consistent generalised inverse J_bar = M^-1 J^T Lambda.

    Args:
        J: shape (N, M), where N and M can be any size
        M: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    return np.zeros((np.shape(J)[1], np.shape(J)[0]))
