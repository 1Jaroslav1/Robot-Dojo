from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray

L1, L2 = 0.6, 0.5


def fk_2r(q):
    return np.array([L1 * np.cos(q[0]) + L2 * np.cos(q[0] + q[1]),
                     L1 * np.sin(q[0]) + L2 * np.sin(q[0] + q[1])])


def jac_2r(q):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-L1 * s1 - L2 * s12, -L2 * s12], [L1 * c1 + L2 * c12, L2 * c12]])


def quintic_scaling(t: float, T: float) -> tuple[float, float]:
    # TODO: return s, sdot (clamped outside [0, T])
    raise NotImplementedError


def limit_acceleration(
    qdot_cmd: ArrayLike,
    qdot_prev: NDArray[np.float64],
    a_max: float,
    dt: float,
) -> NDArray[np.float64]:
    """Args:
        qdot_cmd: shape (3,)
        qdot_prev: shape (3,)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError


def safe_track_step(
    q: NDArray[np.float64],
    qdot_prev: NDArray[np.float64],
    t: float,
    p_a: NDArray[np.float64],
    p_b: NDArray[np.float64],
    T: float,
    K: float,
    a_max: float,
    dt: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        qdot_prev: shape (2,)
        p_a: shape (2,)
        p_b: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    raise NotImplementedError
