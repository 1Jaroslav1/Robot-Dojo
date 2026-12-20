from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def null_space(A: NDArray[np.float64], tol: float = None) -> NDArray[np.float64]:
    """Orthonormal null-space basis of A (columns), shape (n, n - rank), via the SVD.
    Singular values <= tol count as zero; default tol = max(m, n) * eps * sigma_max.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def jacobian_3r(q: NDArray[np.float64], L: NDArray[np.float64]) -> NDArray[np.float64]:
    """2x3 position Jacobian d(x, y)/dq of a planar 3R arm with link lengths L.

    Args:
        q: shape (3,)
        L: shape (3,)

    Returns:
        shape (2, 3)
    """
    raise NotImplementedError


def self_motion(
    q: NDArray[np.float64],
    L: NDArray[np.float64],
    tol: float = None,
) -> NDArray[np.float64]:
    """Joint directions that do not move the hand: null_space(jacobian_3r(q, L), tol).

    Args:
        q: shape (3,)
        L: shape (3,)

    Returns:
        shape (3, N), where N can be any size
    """
    raise NotImplementedError
