from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def manipulability(J: NDArray[np.float64]) -> float:
    """Args:
        J: shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError


def manipulability_grid(
    l1: float,
    l2: float,
    n: int,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    """Return q1s, q2s, W with W[i, j] = w(q1s[i], q2s[j]).

    Returns:
        ((N,), (N,), (N, M))
    """
    # TODO
    raise NotImplementedError


def singular_mask(W: NDArray[np.float64], rel_tol: float = 1e-3) -> NDArray[np.bool_]:
    """Args:
        W: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError
