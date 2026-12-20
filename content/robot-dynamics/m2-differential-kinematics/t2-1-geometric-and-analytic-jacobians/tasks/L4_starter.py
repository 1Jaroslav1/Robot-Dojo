from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def jacobian_planar(q: NDArray[np.float64], lengths: NDArray[np.float64]) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        lengths: shape (N,), where N can be any size

    Returns:
        shape (2, N), where N can be any size
    """
    # TODO
    raise NotImplementedError


def jacobian_dot_planar(q: ArrayLike, qd: ArrayLike, lengths: ArrayLike) -> NDArray[np.float64]:
    """Analytic time derivative of the planar position Jacobian.

    Args:
        q: shape (N,), where N can be any size
        qd: shape (N,), where N can be any size
        lengths: shape (N,), where N can be any size

    Returns:
        shape (2, N), where N can be any size
    """
    # TODO
    raise NotImplementedError
