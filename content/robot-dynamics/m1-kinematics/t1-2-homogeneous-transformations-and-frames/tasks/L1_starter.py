from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def make_T(C: NDArray[np.float64], r: ArrayLike) -> NDArray[np.float64]:
    """4x4 homogeneous transform [[C, r], [0, 0, 0, 1]].

    Args:
        C: shape (3, 3)
        r: shape (3,)

    Returns:
        shape (4, 4)
    """
    raise NotImplementedError


def transform_point(T: NDArray[np.float64], p: ArrayLike) -> NDArray[np.float64]:
    """Return T applied to the 3D point p, as a 3-vector.

    Args:
        T: shape (4, 4)
        p: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError
