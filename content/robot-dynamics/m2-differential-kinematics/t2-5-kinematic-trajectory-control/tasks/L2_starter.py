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


def circle_reference(
    t: float,
    center: ArrayLike,
    radius: float,
    period: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Args:
        center: shape (2,)

    Returns:
        ((2,), (2,))
    """
    # TODO: return p_d, v_d
    raise NotImplementedError


def track_step(
    q: NDArray[np.float64],
    p_d: NDArray[np.float64],
    v_d: NDArray[np.float64],
    K: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        p_d: shape (2,)
        v_d: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO: return qdot
    raise NotImplementedError
