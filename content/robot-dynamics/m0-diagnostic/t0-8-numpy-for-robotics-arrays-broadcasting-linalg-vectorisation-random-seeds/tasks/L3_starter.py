from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def random_rotations(n: int, rng) -> NDArray[np.float64]:
    """(n, 3, 3) random rotation matrices from QR of normal matrices drawn from rng.

    Returns:
        shape (N, 3, 3), where N can be any size
    """
    raise NotImplementedError


def apply_batch(C: NDArray[np.float64], v: NDArray[np.float64]) -> NDArray[np.float64]:
    """(n, 3, 3), (n, 3) -> (n, 3): C[k] @ v[k] for every k, no loops.

    Args:
        C: shape (N, 3, 3), where N can be any size
        v: shape (N, 3), where N can be any size

    Returns:
        shape (N, 3), where N can be any size
    """
    raise NotImplementedError


def orthogonality_errors(C: NDArray[np.float64]) -> NDArray[np.float64]:
    """(n, 3, 3) -> (n,): max |C_k^T C_k - I| per matrix.

    Args:
        C: shape (N, 3, 3), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def are_rotations(C: NDArray[np.float64], tol: float = 1e-9) -> NDArray[np.bool_]:
    """(n, 3, 3) -> bool (n,): orthogonal within tol and det > 0.

    Args:
        C: shape (N, 3, 3), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def solve_batch(A: NDArray[np.float64], b: NDArray[np.float64]) -> NDArray[np.float64]:
    """(n, 3, 3), (n, 3) -> (n, 3): solves A[k] x[k] = b[k], no inverse, no loops.

    Args:
        A: shape (N, 3, 3), where N can be any size
        b: shape (N, 3), where N can be any size

    Returns:
        shape (N, 3), where N can be any size
    """
    raise NotImplementedError
