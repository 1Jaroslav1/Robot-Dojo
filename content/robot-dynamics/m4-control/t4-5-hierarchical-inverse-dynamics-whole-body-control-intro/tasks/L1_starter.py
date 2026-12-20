from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def task_to_ls(
    J: ArrayLike,
    dJdq: ArrayLike,
    xdd_des: ArrayLike,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Write the acceleration task J ddq + Jdot dq = xdd_des as min ||A ddq - b||^2.
    Return (A, b).

    Args:
        J: shape (N, M), where N and M can be any size
        dJdq: shape (N,), where N can be any size
        xdd_des: shape (N,), where N can be any size

    Returns:
        ((N, M), (N,))
    """
    # TODO
    return np.zeros_like(np.asarray(J, float)), np.zeros(len(xdd_des))


def solve_ls(A: NDArray[np.float64], b: NDArray[np.float64]) -> NDArray[np.float64]:
    """Minimum-norm least-squares solution of min ||A x - b||^2.

    Args:
        A: shape (N, M), where N and M can be any size
        b: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    return np.zeros(np.shape(A)[1])
