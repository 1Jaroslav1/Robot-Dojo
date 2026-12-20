from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import NDArray


class Dual:
    """Dual number val + der * eps with eps**2 = 0."""

    def __init__(self, val, der=0.0):
        self.val = float(val)
        self.der = float(der)

    # TODO: __add__, __radd__, __sub__, __rsub__, __mul__, __rmul__,
    #       __truediv__, __rtruediv__, __neg__ (Dual with Dual, and Dual with plain numbers)


def sin(x):
    """sin for floats and Dual numbers."""
    raise NotImplementedError


def cos(x):
    """cos for floats and Dual numbers."""
    raise NotImplementedError


def exp(x):
    """exp for floats and Dual numbers."""
    raise NotImplementedError


def jacobian_ad(f: Callable, x: NDArray[np.float64]) -> NDArray[np.float64]:
    """Forward-mode AD Jacobian of f: R^n -> R^m (f returns a list of m numbers/Duals), shape (m, n).

    Args:
        x: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def fk_2r(q, l1=1.0, l2=1.0):
    """[x, y] of a planar 2R arm, written with the sin/cos above so it works on Dual numbers."""
    return [l1 * cos(q[0]) + l2 * cos(q[0] + q[1]), l1 * sin(q[0]) + l2 * sin(q[0] + q[1])]
