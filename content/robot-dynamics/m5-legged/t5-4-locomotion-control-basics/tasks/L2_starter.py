from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray

def swing_foot(
    p0: ArrayLike,
    p1: ArrayLike,
    h: float,
    T: float,
    t: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """(position (2,), velocity (2,)) of the swing foot at time t.

    Args:
        p0: shape (2,)
        p1: shape (2,)

    Returns:
        ((2,), (2,))
    """
    # TODO
    raise NotImplementedError("swing_foot")
