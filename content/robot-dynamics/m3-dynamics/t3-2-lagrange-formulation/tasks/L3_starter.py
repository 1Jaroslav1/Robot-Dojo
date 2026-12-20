from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def cartpole_M(q: ArrayLike, mc: float, mp: float, l: float) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    return np.eye(2)  # TODO


def cartpole_b(
    q: NDArray[np.float64],
    qd: NDArray[np.float64],
    mc: float,
    mp: float,
    l: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        qd: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO


def cartpole_g(
    q: NDArray[np.float64],
    mc: float,
    mp: float,
    l: float,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO


def simulate_cartpole(
    q0: ArrayLike,
    qd0: ArrayLike,
    F: float,
    dt: float,
    n_steps: int,
    mc: float,
    mp: float,
    l: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Args:
        q0: shape (2,)
        qd0: shape (2,)

    Returns:
        ((N, 2), (N, 2))
    """
    Q = np.zeros((n_steps + 1, 2)); QD = np.zeros((n_steps + 1, 2))
    Q[0], QD[0] = q0, qd0
    # TODO: RK4 on (q, qd) with qdd = M^-1 (tau - b - g), tau = (F, 0)
    return Q, QD
