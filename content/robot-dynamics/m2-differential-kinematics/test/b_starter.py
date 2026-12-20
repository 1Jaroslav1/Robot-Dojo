from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray

LENGTHS = np.array([0.5, 0.4, 0.3])  # planar 3R arm (given)


def fk_3r(q):
    phi = np.cumsum(q)
    return np.array([np.sum(LENGTHS * np.cos(phi)), np.sum(LENGTHS * np.sin(phi))])


def jac_3r(q):
    phi = np.cumsum(q)
    J = np.zeros((2, 3))
    for i in range(3):
        J[0, i] = -np.sum(LENGTHS[i:] * np.sin(phi[i:]))
        J[1, i] = np.sum(LENGTHS[i:] * np.cos(phi[i:]))
    return J


def dls(J: NDArray[np.float64], v: ArrayLike, lam: float) -> NDArray[np.float64]:
    """Damped least squares: J^T (J J^T + lam^2 I)^-1 v.

    Args:
        J: shape (N, M), where N and M can be any size
        v: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError


def dls_controller(
    q: NDArray[np.float64],
    p_d: NDArray[np.float64],
    v_d: NDArray[np.float64],
    lam: float = 0.05,
    K: float = 10.0,
) -> NDArray[np.float64]:
    """Joint rates for the 3R arm to follow p_d(t) with feed-forward v_d.

    Args:
        q: shape (3,)
        p_d: shape (2,)
        v_d: shape (2,)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError
