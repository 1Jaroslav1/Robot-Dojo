from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def osc_torque(
    J: NDArray[np.float64],
    M: NDArray[np.float64],
    dJdq: NDArray[np.float64],
    b: NDArray[np.float64],
    g: NDArray[np.float64],
    x: NDArray[np.float64],
    dx: NDArray[np.float64],
    x_d: NDArray[np.float64],
    dx_d: NDArray[np.float64],
    ddx_d: NDArray[np.float64],
    Kp: NDArray[np.float64],
    Kd: NDArray[np.float64],
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Return (Lambda, tau) for operational-space control at one state:
        Lambda = (J M^-1 J^T)^-1
        a* = ddx_d + Kd (dx_d - dx) + Kp (x_d - x)
        F = Lambda (a* - dJdq) + Lambda J M^-1 b + Lambda J M^-1 g
        tau = J^T F
    (square J: no null space.)

    Args:
        J: shape (2, 2)
        M: shape (2, 2)
        dJdq: shape (2,)
        b: shape (2,)
        g: shape (2,)
        x: shape (2,)
        dx: shape (2,)
        x_d: shape (2,)
        dx_d: shape (2,)
        ddx_d: shape (2,)
        Kp: shape (2, 2)
        Kd: shape (2, 2)

    Returns:
        ((2, 2), (2,))
    """
    # TODO
    return np.zeros((2, 2)), np.zeros(2)
