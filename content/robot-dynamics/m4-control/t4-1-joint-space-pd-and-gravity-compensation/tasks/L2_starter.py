from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

G = 9.81
L1, L2 = 0.6, 0.4      # link lengths [m]
M1, M2 = 2.0, 1.0      # point masses at the tip of link 1 and link 2 [kg]


def gravity(q: NDArray[np.float64]) -> NDArray[np.float64]:
    """g(q) of the 2R arm (q measured from +x, relative joint angles, gravity -y).

    Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)


def pd_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    q_d: NDArray[np.float64],
    Kp: NDArray[np.float64],
    Kd: NDArray[np.float64],
    compensate: bool,
) -> NDArray[np.float64]:
    """tau = Kp (q_d - q) - Kd dq  (+ g(q) when compensate is True). Kp, Kd: 2x2.

    Args:
        q: shape (2,)
        dq: shape (2,)
        q_d: shape (2,)
        Kp: shape (2, 2)
        Kd: shape (2, 2)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)


def pd_offset(q_d: NDArray[np.float64], Kp: NDArray[np.float64]) -> NDArray[np.float64]:
    """Steady-state error e = q_d - q_ss of PLAIN PD (no compensation).
    At rest Kp e = g(q_d - e); solve it (fixed-point iteration converges here).

    Args:
        q_d: shape (2,)
        Kp: shape (2, 2)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)
