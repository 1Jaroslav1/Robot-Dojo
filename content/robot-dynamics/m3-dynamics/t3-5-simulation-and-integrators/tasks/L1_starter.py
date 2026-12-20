from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def pendulum_energy(q: ArrayLike, qd: ArrayLike, l: float = 1.0, g: float = 9.81) -> ArrayLike:
    """Args:
        q: a number or (N,)
        qd: a number or (N,)

    Returns:
        a number or (N,)
    """
    return 0.0 * np.asarray(q)  # TODO


def explicit_euler_pendulum(
    q0: float,
    qd0: float,
    dt: float,
    n_steps: int,
    l: float = 1.0,
    g: float = 9.81,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Returns:
        ((N,), (N,))
    """
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    # TODO
    return Q, QD
