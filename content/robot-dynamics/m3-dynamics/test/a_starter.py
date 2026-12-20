from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def M_pr(q: NDArray[np.float64], m1: float, m2: float, l: float) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    return np.eye(2)  # TODO


def b_pr(
    q: NDArray[np.float64],
    qd: NDArray[np.float64],
    m1: float,
    m2: float,
    l: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        qd: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO


def g_pr(q: ArrayLike, m1: float, m2: float, l: float, g: float = 9.81) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    return np.zeros(2)  # TODO
