from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def M_2r(q: ArrayLike, m1: float, m2: float, l1: float, l2: float) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    # TODO
    return np.eye(2)


def b_2r(
    q: NDArray[np.float64],
    qd: NDArray[np.float64],
    m1: float,
    m2: float,
    l1: float,
    l2: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        qd: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)


def g_2r(
    q: ArrayLike,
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
    # TODO
    return np.zeros(2)
