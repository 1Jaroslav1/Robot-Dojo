from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def jacobian_2r(q: NDArray[np.float64], l1: float, l2: float) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    return np.zeros((2, 2))  # TODO


def gravity_2r(
    q: NDArray[np.float64],
    m1: float,
    m2: float,
    l1: float,
    l2: float,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO


def static_torques(
    q: NDArray[np.float64],
    F_ext: NDArray[np.float64],
    m1: float,
    m2: float,
    l1: float,
    l2: float,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        F_ext: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO: g(q) - J^T F_ext


def holding_torques(
    q: ArrayLike,
    m1: float,
    m2: float,
    l1: float,
    l2: float,
    m_payload: float,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO
