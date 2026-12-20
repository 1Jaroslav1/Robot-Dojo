from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def hat(w: NDArray[np.float64]) -> NDArray[np.float64]:
    """3-vector -> skew-symmetric matrix.

    Args:
        w: shape (3,)

    Returns:
        shape (3, 3)
    """
    # TODO
    raise NotImplementedError("hat")


def vee(S: NDArray[np.float64]) -> NDArray[np.float64]:
    """Skew-symmetric matrix -> 3-vector (inverse of hat).

    Args:
        S: shape (3, 3)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError("vee")


def attitude_error(R: NDArray[np.float64], R_d: NDArray[np.float64]) -> NDArray[np.float64]:
    """e_R = 1/2 vee(R_d^T R - R^T R_d).

    Args:
        R: shape (3, 3)
        R_d: shape (3, 3)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError("attitude_error")


def so3_control(
    R: NDArray[np.float64],
    omega: NDArray[np.float64],
    R_d: NDArray[np.float64],
    J: NDArray[np.float64],
    kR: float,
    kW: float,
) -> NDArray[np.float64]:
    """Body torque -kR e_R - kW omega + omega x J omega (desired body rate = 0).

    Args:
        R: shape (3, 3)
        omega: shape (3,)
        R_d: shape (3, 3)
        J: shape (3, 3)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError("so3_control")


def desired_rotation(
    a_des: ArrayLike,
    yaw: float,
    g: float = 9.81,
) -> tuple[NDArray[np.float64], float]:
    """Desired attitude R_d and thrust per unit mass for a desired world acceleration and yaw.
    b3 along a_des + g e_z, b2 = b3 x b1c / |...| with b1c = (cos yaw, sin yaw, 0), b1 = b2 x b3.

    Args:
        a_des: shape (3,)

    Returns:
        ((3, 3), ·)
    """
    # TODO
    raise NotImplementedError("desired_rotation")
