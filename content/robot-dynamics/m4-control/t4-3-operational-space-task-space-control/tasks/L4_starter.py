from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def osc_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    x_d: NDArray[np.float64],
    dx_d: NDArray[np.float64],
    ddx_d: NDArray[np.float64],
    model: dict,
    Kp: float,
    Kd: float,
    Kn: float,
) -> NDArray[np.float64]:
    """Your operational-space controller from L2 (paste it here).

    Args:
        q: shape (3,)
        dq: shape (3,)
        x_d: shape (2,)
        dx_d: shape (2,)
        ddx_d: shape (2,)

    Returns:
        shape (3,)
    """
    # TODO
    return model["g"](q)


def kinematic_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    x_d: ArrayLike,
    dx_d: NDArray[np.float64],
    model: dict,
    Kp: float,
    Kd: float,
) -> NDArray[np.float64]:
    """Kinematic (resolved-rate) control with a joint PD inner loop:
        J_pinv = pseudo-inverse of J(q)
        dq_ref = J_pinv dx_d,   dq_err = J_pinv (x_d - fk(q))   (a small IK step)
        tau = Kp dq_err + Kd (dq_ref - dq) + g(q)
    Kp, Kd: scalar joint gains. No M, no b, no Lambda: the arm's dynamics are
    left to the joint PD.

    Args:
        q: shape (3,)
        dq: shape (3,)
        x_d: shape (2,)
        dx_d: shape (2,)

    Returns:
        shape (3,)
    """
    # TODO
    return model["g"](q)
