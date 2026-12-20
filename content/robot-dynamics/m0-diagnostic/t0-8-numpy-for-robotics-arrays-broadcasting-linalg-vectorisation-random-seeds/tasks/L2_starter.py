from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def pairwise_distances(
    P: NDArray[np.float64],
    Q: NDArray[np.float64] = None,
) -> NDArray[np.float64]:
    """(N, d), (M, d) -> (N, M) Euclidean distances, by broadcasting, no loops.

    Args:
        P: shape (N, M), where N and M can be any size
        Q: shape (4, 2)

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def pairwise_loop(P: NDArray[np.float64]) -> NDArray[np.float64]:
    """(N, d) -> (N, N) distances with two Python loops (reference).

    Args:
        P: shape (N, 3), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def nearest_neighbour(P: NDArray[np.float64]) -> NDArray[np.int64]:
    """(N, d) -> (N,) index of each point's nearest other point, no loops.

    Args:
        P: shape (N, 3), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError
