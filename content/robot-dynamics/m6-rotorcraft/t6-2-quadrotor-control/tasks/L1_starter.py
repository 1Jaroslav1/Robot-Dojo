from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def hover_linearisation(
    m: float,
    J: float,
    g: float = 9.81,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Return (A, B): A is 6x6, B is 6x2, the Jacobians of f at hover.

    state (x, z, theta, xd, zd, thetad), input (dT, tau).

    Returns:
        ((6, 6), (6, 2))
    """
    # TODO: positions integrate velocities; differentiate the accelerations at theta = 0, T = m g
    raise NotImplementedError("hover_linearisation")
