from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def osc_pose_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    x_d: ArrayLike,
    model: dict,
    Kp: float,
    Kd: float,
    q_post: NDArray[np.float64],
    Kq: float,
    Dq: float,
) -> NDArray[np.float64]:
    """Set-point operational-space control of the tip POSE (x, y, phi) of a planar
    4-DoF arm, plus a posture task in the null space.
    model: M, b, g, J (3 x 4, rows x, y, phi), Jdot_dq (3,), fk(q) -> (x, y, phi).
        e = x_d - fk(q)  (wrap the angle error to [-pi, pi))
        F = Lambda (Kp e - Kd J dq - Jdot_dq) + Lambda J M^-1 b
        tau0 = Kq (q_post - q) - Dq dq
        tau = J^T F + g(q) + N^T tau0,   N^T = I - J^T J_bar^T
    Kp, Kd: scalars or 3x3; Kq, Dq: scalars or 4x4.

    Args:
        q: shape (4,)
        dq: shape (4,)
        x_d: shape (3,)
        q_post: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO
    return model["g"](q)
