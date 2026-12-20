from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def inv_T(T: NDArray[np.float64]) -> NDArray[np.float64]:
    """Closed-form inverse of a 4x4 homogeneous transform.

    Args:
        T: shape (4, 4)

    Returns:
        shape (4, 4)
    """
    raise NotImplementedError


def point_in_B(T_AB: NDArray[np.float64], p_A: ArrayLike) -> NDArray[np.float64]:
    """Return the point p_A (written in A) written in frame B.

    Args:
        T_AB: shape (4, 4)
        p_A: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError
