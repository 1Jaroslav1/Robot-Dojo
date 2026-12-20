from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def fk_2r(q: ArrayLike, l1: float = 1.0, l2: float = 1.0) -> NDArray[np.float64]:
    """End-effector [x, y] of a planar 2R arm. q in radians, q2 relative to link 1.

    Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    raise NotImplementedError
