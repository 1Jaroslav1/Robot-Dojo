from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def hand_eye(As: ArrayLike, Bs: ArrayLike) -> NDArray[np.float64]:
    """Estimate X (4x4) from lists of 4x4 transforms with A_i X = X B_i.

    Args:
        As: shape (N, 4, 4), where N can be any size
        Bs: shape (N, 4, 4), where N can be any size

    Returns:
        shape (4, 4)
    """
    raise NotImplementedError
