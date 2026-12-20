from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def skew(w: ArrayLike) -> NDArray[np.float64]:
    """3x3 matrix [w]x with skew(w) @ v == np.cross(w, v).

    Args:
        w: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def vee(S: ArrayLike) -> NDArray[np.float64]:
    """Inverse of skew: return w from a skew-symmetric 3x3 matrix.

    Args:
        S: shape (3, 3)

    Returns:
        shape (3,)
    """
    raise NotImplementedError
