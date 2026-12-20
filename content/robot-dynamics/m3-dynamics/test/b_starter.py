from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def mass_matrix(links: list, q: NDArray[np.float64]) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    return np.eye(len(links))  # TODO


def gravity(links: list, q: ArrayLike, g: float = 9.81) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    return np.zeros(len(links))  # TODO
