from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike


def solve_linear(a: float, x0: float, t: ArrayLike) -> ArrayLike:
    """Exact solution x(t) of x_dot = a x with x(0) = x0 (t may be an array).

    Args:
        t: a number or (7,)

    Returns:
        a number or (7,)
    """
    raise NotImplementedError


def time_to_fraction(a: float, frac: float) -> float:
    """Time at which x(t) = frac * x0 for x_dot = a x (a < 0, 0 < frac < 1)."""
    raise NotImplementedError


def euler_linear(a: float, x0: float, t_end: float, n: int) -> float:
    """Explicit Euler with n equal steps from t = 0 to t_end; return x_n."""
    raise NotImplementedError
