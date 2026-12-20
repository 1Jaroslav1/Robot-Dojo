from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def friction_torque(qd: float, viscous: float, coulomb: float, eps: float = 0.01) -> float:
    return 0.0  # TODO


def limit_torque(q: float, qd: float, q_min: float, q_max: float, k: float, c: float) -> float:
    return 0.0  # TODO


def simulate(
    q0: float,
    qd0: float,
    dt: float,
    n_steps: int,
    p: dict,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Returns:
        ((N,), (N,))
    """
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    # TODO: semi-implicit Euler with gravity, friction and limits
    return Q, QD
