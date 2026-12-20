from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def eig_sym2(A: ArrayLike) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Closed-form eigen-decomposition of a symmetric 2x2 matrix [[a, b], [b, d]].
    Return (lams, V): eigenvalues ascending (shape (2,)) and unit eigenvectors as the COLUMNS of V,
    so that A @ V = V @ diag(lams). np.linalg.eig/eigh/eigvals/eigvalsh/svd are not allowed.

    Args:
        A: shape (2, 2)

    Returns:
        ((2,), (2, 2))
    """
    raise NotImplementedError


def eigvals2(A: ArrayLike) -> NDArray[np.float64]:
    """Eigenvalues of a general real 2x2 matrix from the characteristic polynomial
    lambda^2 - tr(A) lambda + det(A) = 0, as a complex array sorted by (real part, imaginary part).

    Args:
        A: shape (2, 2)

    Returns:
        shape (2,)
    """
    raise NotImplementedError


def is_pos_def(A: NDArray[np.float64]) -> tuple[bool, bool, bool]:
    """Positive definiteness of a symmetric matrix tested three ways.
    Return (by_eigenvalues, by_cholesky, by_minors):
      by_eigenvalues: min eigenvalue > 1e-12 * max(1, max |eigenvalue|)  (np.linalg.eigvalsh is fine here)
      by_cholesky:    np.linalg.cholesky succeeds
      by_minors:      every leading minor det(A[:k, :k]) > 1e-12 * max(1, max|A|) ** k
    Raise ValueError if A is not symmetric.

    Args:
        A: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError
