from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def osc_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    x_d: ArrayLike,
    dx_d: NDArray[np.float64],
    ddx_d: NDArray[np.float64],
    model: dict,
    Kp: float,
    Kd: float,
    Kn: float,
) -> NDArray[np.float64]:
    """Operational-space control of the tip POSITION of a redundant planar arm.
    model: M(q), b(q, dq), g(q), J(q) (2 x n), Jdot_dq(q, dq) (2,), fk(q) (2,).
        x = fk(q), dx = J dq
        a* = ddx_d + Kd (dx_d - dx) + Kp (x_d - x)
        Lambda = (J M^-1 J^T)^-1
        F = Lambda (a* - Jdot_dq) + Lambda J M^-1 b          (mu folded in)
        tau = J^T F + g(q) + N^T (-Kn dq),   N^T = I - J^T J_bar^T,  J_bar = M^-1 J^T Lambda
    (J^T p + N^T g = g, so adding g(q) in full compensates gravity in task and null space.)
    Kp, Kd: scalars or 2x2; Kn: scalar joint damping inside the null space.

    Args:
        q: shape (N,), where N can be any size
        dq: shape (N,), where N can be any size
        x_d: shape (2,)
        dx_d: shape (2,)
        ddx_d: shape (2,)

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    return model["g"](q)
