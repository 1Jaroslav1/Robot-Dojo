from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def cgs_qr(A: NDArray[np.float64]) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Classical Gram-Schmidt: thin QR of an (m, n) matrix with m >= n.
    Return Q (m, n) with orthonormal columns and upper-triangular R (n, n) with R[j, j] > 0.
    Raise ValueError if a column is (numerically) dependent on the previous ones. np.linalg.qr is not allowed.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        ((N, M), (N, M))
    """
    raise NotImplementedError


def mgs_qr(A: NDArray[np.float64]) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Modified Gram-Schmidt: same contract as cgs_qr, but each new direction is removed from all
    remaining columns immediately.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        ((N, M), (N, M))
    """
    raise NotImplementedError


def orthogonality_loss(Q: NDArray[np.float64]) -> float:
    """||Q^T Q - I||_F.

    Args:
        Q: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def loss_study(kappas: ArrayLike, m: int = 40, n: int = 10, seed: int = 0) -> ArrayLike:
    """For each kappa build A = U diag(logspace(0, -log10(kappa), n)) V^T with random orthonormal U (m, n)
    and V (n, n) from np.random.default_rng(seed) (draw U then V for each kappa, in order, with
    np.linalg.qr(rng.normal(size=...))[0]) and return a list of (kappa, loss_cgs, loss_mgs).

    Args:
        kappas: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError
