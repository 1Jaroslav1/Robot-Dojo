from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def clamp_joint_rates(qdot: ArrayLike, qdot_max: ArrayLike) -> NDArray[np.float64]:
    """Args:
        qdot: shape (N,), where N can be any size
        qdot_max: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError


def scale_joint_rates(qdot: ArrayLike, qdot_max: ArrayLike) -> NDArray[np.float64]:
    """Args:
        qdot: shape (N,), where N can be any size
        qdot_max: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError


def task_direction_error(J: NDArray[np.float64], qdot_ref: ArrayLike, qdot_new: ArrayLike) -> float:
    """Args:
        J: shape (N, M), where N and M can be any size
        qdot_ref: shape (N,), where N can be any size
        qdot_new: shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError
