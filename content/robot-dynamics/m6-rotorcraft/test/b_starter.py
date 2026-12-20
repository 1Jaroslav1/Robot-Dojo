from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def attitude_torque(
    rpy: ArrayLike,
    omega: ArrayLike,
    rpy_des: ArrayLike,
    J: NDArray[np.float64],
    k_angle: ArrayLike,
    k_rate: ArrayLike,
) -> NDArray[np.float64]:
    """Cascaded attitude controller. Returns the body torque (3,).

    Args:
        rpy: shape (3,)
        omega: shape (3,)
        rpy_des: shape (3,)
        J: shape (3, 3)
        k_angle: shape (3,)
        k_rate: shape (3,)

    Returns:
        shape (3,)
    """
    # TODO 1: wrapped angle error -> desired rate (outer P)
    # TODO 2: rate error -> J @ (k_rate * err) + omega x J omega (inner P)
    raise NotImplementedError("attitude_torque")
