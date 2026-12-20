from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def link_jacobians_2r(
    q: ArrayLike,
    l1: float,
    l2: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Args:
        q: shape (2,)

    Returns:
        ((2, 2), (2, 2))
    """
    # TODO: position Jacobians of the elbow mass and the tip mass
    return np.zeros((2, 2)), np.zeros((2, 2))


def M_jacobian_sum(
    q: NDArray[np.float64],
    m1: float,
    m2: float,
    l1: float,
    l2: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    J1, J2 = link_jacobians_2r(q, l1, l2)
    # TODO
    return np.eye(2)
