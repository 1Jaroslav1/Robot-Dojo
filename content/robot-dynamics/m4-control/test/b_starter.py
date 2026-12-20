from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

G = 9.81
L1, L2 = 0.5, 0.5      # link lengths [m]
M1, M2 = 1.5, 1.0      # point masses at the tips of link 1 and link 2 [kg]
TAU_MAX = 40.0         # the motors saturate at +-40 N m


def gravity(q: NDArray[np.float64]) -> NDArray[np.float64]:
    """g(q) of this 2R arm (q from +x, gravity -y).

    Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)


def controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    q_d: NDArray[np.float64],
) -> NDArray[np.float64]:
    """PD + gravity compensation with gains of your choice. Return tau (2,).

    Args:
        q: shape (2,)
        dq: shape (2,)
        q_d: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)
