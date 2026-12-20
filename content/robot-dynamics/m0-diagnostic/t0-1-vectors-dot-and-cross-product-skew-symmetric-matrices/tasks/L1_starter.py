from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def cross(a: ArrayLike, b: ArrayLike) -> NDArray[np.float64]:
    """Return a x b for 3-vectors a, b, written out component by component (no np.cross).

    Args:
        a: shape (3,)
        b: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError


def angle(a: NDArray[np.float64], b: NDArray[np.float64]) -> float:
    """Angle between a and b in radians, in [0, pi]. Raise ValueError if a or b is the zero vector.

    Args:
        a: shape (3,)
        b: shape (3,)
    """
    raise NotImplementedError


def project(a: NDArray[np.float64], b: NDArray[np.float64]) -> NDArray[np.float64]:
    """Vector projection of a onto the direction of b. Raise ValueError if b is the zero vector.

    Args:
        a: shape (3,)
        b: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError


def triangle_area(p: ArrayLike, q: ArrayLike, r: ArrayLike) -> float:
    """Area of the triangle with corners p, q, r in 3D.

    Args:
        p: shape (3,)
        q: shape (3,)
        r: shape (3,)
    """
    raise NotImplementedError
