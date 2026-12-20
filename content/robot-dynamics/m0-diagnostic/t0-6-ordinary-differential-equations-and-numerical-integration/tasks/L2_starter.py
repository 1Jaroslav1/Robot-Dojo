from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import ArrayLike, NDArray


def oscillator_rhs(zeta: float, omega: float) -> Callable:
    """Return f(t, s) for x_dd + 2 zeta omega x_d + omega^2 x = 0 with state s = (x, v)."""
    raise NotImplementedError


def euler(f: Callable, s0: NDArray[np.float64], t_end: float, n: int) -> NDArray[np.float64]:
    """Explicit Euler, n equal steps from t = 0. Returns the trajectory, shape (n + 1, len(s0)).

    Args:
        s0: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def rk4(f: Callable, s0: NDArray[np.float64], t_end: float, n: int) -> NDArray[np.float64]:
    """Classic RK4, n equal steps from t = 0. Returns the trajectory, shape (n + 1, len(s0)).

    Args:
        s0: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def analytic(zeta: float, omega: float, x0: float, v0: float, t: ArrayLike) -> ArrayLike:
    """Exact x(t) for zeta < 1, zeta == 1 and zeta > 1 (t may be an array).

    Args:
        t: a number or (N,)

    Returns:
        a number or (N,)
    """
    raise NotImplementedError
