from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def svd_via_eig(
    A: NDArray[np.float64],
    rtol: float = 1e-7,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    """Thin SVD of any real (m, n) matrix from the eigen-decomposition of A^T A (np.linalg.eigh).

    With p = min(m, n) return (U, s, Vt): U (m, p) and Vt (p, n) with orthonormal columns / rows,
    s (p,) non-negative and descending, and A = U @ diag(s) @ Vt.
    sigma_i = sqrt(max(lambda_i, 0)); u_i = A v_i / sigma_i when sigma_i > rtol * sigma_1, otherwise
    set sigma_i = 0 and complete U with any orthonormal vectors. The default rtol = 1e-7 is about
    sqrt(eps): eigenvalues of A^T A carry an absolute error of about eps * sigma_1^2, so singular values
    below sqrt(eps) * sigma_1 cannot be told apart from zero on this route. np.linalg.svd is not allowed.

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        ((N, M), (N,), (N, M))
    """
    raise NotImplementedError


def smallest_sigma_two_ways(A: NDArray[np.float64]) -> tuple[float, float]:
    """Return (via_eig, via_svd): the smallest singular value from your svd_via_eig and from np.linalg.svd.

    Args:
        A: shape (2, 3)
    """
    raise NotImplementedError
