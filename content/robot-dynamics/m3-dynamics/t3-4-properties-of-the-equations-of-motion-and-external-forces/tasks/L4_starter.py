from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def constrained_dynamics(
    M: NDArray[np.float64],
    h: NDArray[np.float64],
    tau: NDArray[np.float64],
    Jc: NDArray[np.float64],
    Jcdot_qd: NDArray[np.float64],
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Args:
        M: shape (N, M), where N and M can be any size
        h: shape (N,), where N can be any size
        tau: shape (N,), where N can be any size
        Jc: shape (N, M), where N and M can be any size
        Jcdot_qd: shape (N,), where N can be any size

    Returns:
        ((N,), (N,))
    """
    n = np.shape(M)[0]; k = np.shape(Jc)[0]
    # TODO: build and solve the KKT system
    return np.zeros(n), np.zeros(k)


def pinned_2r_contact_force(
    q: NDArray[np.float64],
    m1: float,
    m2: float,
    l1: float,
    l2: float,
    tau: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        tau: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO
