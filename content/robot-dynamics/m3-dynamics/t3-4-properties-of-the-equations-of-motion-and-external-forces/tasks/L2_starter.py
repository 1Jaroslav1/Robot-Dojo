from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def C_2r(
    q: ArrayLike,
    qd: ArrayLike,
    m1: float,
    m2: float,
    l1: float,
    l2: float,
) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)
        qd: shape (2,)

    Returns:
        shape (2, 2)
    """
    # TODO: Christoffel-symbol Coriolis matrix
    return np.zeros((2, 2))


def Mdot_2r(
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
        shape (2, 2)
    """
    return np.zeros((2, 2))  # TODO


def skew_residual(
    q: NDArray[np.float64],
    qd: NDArray[np.float64],
    m1: float,
    m2: float,
    l1: float,
    l2: float,
) -> float:
    """Args:
        q: shape (2,)
        qd: shape (2,)
    """
    N = Mdot_2r(q, qd, m1, m2, l1, l2) - 2 * C_2r(q, qd, m1, m2, l1, l2)
    return float(np.max(np.abs(N + N.T)))
