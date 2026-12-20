from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def fk_2r(q, l1=1.0, l2=1.0):
    return np.array([l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]),
                     l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])])


def jac_2r(q, l1=1.0, l2=1.0):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def pinv_solve(J: NDArray[np.float64], xdot: NDArray[np.float64]) -> NDArray[np.float64]:
    """Args:
        J: shape (N, M), where N and M can be any size
        xdot: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError


def dls_solve(J: NDArray[np.float64], xdot: ArrayLike, lam: float) -> NDArray[np.float64]:
    """Args:
        J: shape (N, M), where N and M can be any size
        xdot: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError


def track_line_2r(
    q0: NDArray[np.float64],
    p_start: NDArray[np.float64],
    p_end: NDArray[np.float64],
    T: float,
    dt: float,
    method: str,
    lam: float = 0.0,
    K: float = 10.0,
) -> dict:
    """Args:
        q0: shape (2,)
        p_start: shape (2,)
        p_end: shape (2,)
    """
    # TODO
    raise NotImplementedError
