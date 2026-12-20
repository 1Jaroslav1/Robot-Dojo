from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def power_iteration(
    A: NDArray[np.float64],
    tol: float = 1e-10,
    max_iter: int = 10000,
    seed: int = 0,
) -> tuple[float, NDArray[np.float64], int]:
    """Dominant eigenpair (largest |lambda|) of a symmetric matrix A.
    Start from np.random.default_rng(seed).normal(size=n), normalise, repeat v <- A v / |A v|,
    lambda = v^T A v (Rayleigh quotient). Stop when ||A v - lambda v|| <= tol * max(1, |lambda|).
    Return (lam, v, iterations) with |v| = 1. Raise RuntimeError if max_iter is reached.
    np.linalg.eig/eigh/eigvals/eigvalsh/svd are not allowed.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        (·, (N,), ·)
    """
    raise NotImplementedError


def top_k_eigs(
    A: NDArray[np.float64],
    k: int,
    tol: float = 1e-10,
    max_iter: int = 10000,
    seed: int = 0,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """The k eigenpairs of largest |lambda| of a symmetric A by deflation A <- A - lam v v^T.
    Return (lams, V): lams ordered by decreasing |lambda|, eigenvectors as columns of V (n, k).

    Args:
        A: shape (6, 6)

    Returns:
        ((3,), (6, 3))
    """
    raise NotImplementedError


def sigma_max(
    J: NDArray[np.float64],
    tol: float = 1e-12,
    max_iter: int = 10000,
    seed: int = 0,
) -> float:
    """Largest singular value of any (m, n) matrix J, by power iteration on J^T J.

    Args:
        J: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError
