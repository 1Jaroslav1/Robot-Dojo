from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def point_line_distance(p: ArrayLike, a: ArrayLike, d: ArrayLike) -> float:
    """Distance from point p to the infinite line {a + s d}. Raise ValueError if d is the zero vector.

    Args:
        p: shape (3,)
        a: shape (3,)
        d: shape (3,)
    """
    raise NotImplementedError


def line_line_closest(
    a1: ArrayLike,
    d1: ArrayLike,
    a2: ArrayLike,
    d2: ArrayLike,
    tol: float = 1e-12,
) -> tuple[float, NDArray[np.float64], NDArray[np.float64]]:
    """Shortest distance between the lines {a1 + s d1} and {a2 + t d2}.

    Return (dist, p1, p2): p1 on line 1, p2 on line 2, |p1 - p2| = dist.
    Lines count as parallel when |d1 x d2| <= tol * |d1| * |d2|; then return p1 = a1 and
    p2 = the foot of the perpendicular from a1 onto line 2.
    Raise ValueError if d1 or d2 is the zero vector.

    Args:
        a1: shape (3,)
        d1: shape (3,)
        a2: shape (3,)
        d2: shape (3,)

    Returns:
        (·, (3,), (3,))
    """
    raise NotImplementedError
