from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def rnea(
    table: list,
    q: ArrayLike,
    qd: ArrayLike,
    qdd: ArrayLike,
    gvec: ArrayLike,
) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        qd: shape (N,), where N can be any size
        qdd: shape (N,), where N can be any size
        gvec: shape (3,)

    Returns:
        shape (N,), where N can be any size
    """
    # TODO: outward pass (w, wd, accelerations), inward pass (forces, moments)
    return np.zeros(len(table))


def crba(table: list, q: ArrayLike) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO: composite rigid bodies from the tip to the base
    return np.eye(len(table))
