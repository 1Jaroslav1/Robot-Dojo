from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def quat_multiply(a: ArrayLike, b: ArrayLike) -> NDArray[np.float64]:
    """Args:
        a: shape (4,)
        b: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO
    raise NotImplementedError


def quat_conjugate(q: ArrayLike) -> NDArray[np.float64]:
    """Args:
        q: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO
    raise NotImplementedError


def quat_error(q_d: ArrayLike, q: ArrayLike) -> NDArray[np.float64]:
    """Rotation vector of q_d * q^-1 (world frame), shortest path.

    Args:
        q_d: shape (4,)
        q: shape (4,)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError
