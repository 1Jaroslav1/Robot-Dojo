from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def d_cos2_dt(q: ArrayLike, qd: ArrayLike) -> ArrayLike:
    """d/dt [cos(q(t))**2] given q and its time derivative qd (q-dot).

    Args:
        q: a number or (5,)
        qd: a number or (5,)

    Returns:
        a number or (5,)
    """
    raise NotImplementedError


def d_sin_sum_dt(q1: float, q2: float, qd1: float, qd2: float) -> float:
    """d/dt [sin(q1(t) + q2(t))]."""
    raise NotImplementedError


def dd_sin_dt2(q: float, qd: float, qdd: float) -> float:
    """Second time derivative d^2/dt^2 [sin(q(t))]."""
    raise NotImplementedError


def grad_f(x: float, y: float) -> NDArray[np.float64]:
    """Gradient (df/dx, df/dy) of f(x, y) = x**2 * y + sin(y), as a numpy array.

    Returns:
        shape (2,)
    """
    raise NotImplementedError
