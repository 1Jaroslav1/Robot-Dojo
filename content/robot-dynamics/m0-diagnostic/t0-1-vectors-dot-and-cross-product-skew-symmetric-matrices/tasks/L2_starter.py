from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def skew(a: ArrayLike) -> NDArray[np.float64]:
    """a: shape (3,) -> [a]x of shape (3, 3); a: shape (N, 3) -> stack of shape (N, 3, 3)."""
    raise NotImplementedError


def unskew(S: NDArray[np.float64]) -> NDArray[np.float64]:
    """Inverse of skew. S: (3, 3) -> (3,); S: (N, 3, 3) -> (N, 3).
    Uses only the skew-symmetric part (S - S^T) / 2, so a slightly noisy S still works."""
    raise NotImplementedError


def cross_batch(A: NDArray[np.float64], B: NDArray[np.float64]) -> NDArray[np.float64]:
    """Row-wise cross products of two (N, 3) arrays, computed as skew(A) @ B[..., None].

    Args:
        A: shape (N, 3), where N can be any size
        B: shape (N, 3), where N can be any size

    Returns:
        shape (N, 3), where N can be any size
    """
    raise NotImplementedError
