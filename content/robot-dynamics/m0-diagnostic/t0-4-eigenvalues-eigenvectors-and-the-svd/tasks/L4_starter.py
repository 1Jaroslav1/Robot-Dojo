from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def low_rank(A: NDArray[np.float64], k: int) -> NDArray[np.float64]:
    """Best rank-k approximation A_k = U[:, :k] diag(s[:k]) Vt[:k] (np.linalg.svd is fine here). k = 0 gives zeros.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def error_curve(
    A: NDArray[np.float64],
) -> tuple[NDArray[np.int64], NDArray[np.float64], NDArray[np.float64]]:
    """For k = 0 .. min(m, n) return (ks, rel2, relF) as arrays:
    rel2[k] = ||A - A_k||_2 / ||A||_2 and relF[k] = ||A - A_k||_F / ||A||_F, measured on the actual residual.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        ((49,), (49,), (49,))
    """
    raise NotImplementedError


def smallest_rank(A: NDArray[np.float64], max_rel_err: float) -> int:
    """Smallest k with ||A - A_k||_2 / ||A||_2 <= max_rel_err, from the singular values only (no residuals).

    Args:
        A: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def storage_ratio(m: int, n: int, k: int) -> float:
    """Numbers stored by a rank-k factorisation (k (m + n + 1)) divided by m n."""
    raise NotImplementedError


def condition_number(A: NDArray[np.float64]) -> float:
    """sigma_max / sigma_min of an (m, n) matrix; np.inf if sigma_min = 0.

    Args:
        A: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def randomized_low_rank(
    A: NDArray[np.float64],
    k: int,
    p: int = 5,
    q: int = 2,
    seed: int = 0,
) -> NDArray[np.float64]:
    """Randomized rank-k approximation (Halko, Martinsson, Tropp):
    Omega = rng.normal(size=(n, k + p)); Y = A Omega; q power steps Y = A (A^T Y) with re-orthonormalisation
    (np.linalg.qr) after each product; Q = qr(Y); B = Q^T A; SVD of the small B; keep k terms.
    Return the (m, n) approximation. Use rng = np.random.default_rng(seed). It must not call
    np.linalg.svd on A itself (only on the small (k + p, n) matrix B).

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError
