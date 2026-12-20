from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def energy(q, qd, l=1.0, g=9.81):
    return 0.5 * l * l * np.asarray(qd) ** 2 - g * l * np.cos(q)


def step(
    method: str,
    q: float,
    qd: float,
    dt: float,
    l: float = 1.0,
    g: float = 9.81,
) -> tuple[float, float]:
    # TODO: "euler", "symplectic", "rk4"
    return q, qd


def simulate(
    method: str,
    q0: float,
    qd0: float,
    dt: float,
    n_steps: int,
    l: float = 1.0,
    g: float = 9.81,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Returns:
        ((2001,), (2001,))
    """
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    for k in range(n_steps):
        Q[k + 1], QD[k + 1] = step(method, Q[k], QD[k], dt, l, g)
    return Q, QD
