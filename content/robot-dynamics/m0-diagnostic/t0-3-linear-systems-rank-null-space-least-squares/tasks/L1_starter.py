from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def rref(A: NDArray[np.float64], tol=None) -> tuple[NDArray[np.float64], ArrayLike]:
    """Reduced row echelon form by Gauss-Jordan elimination with partial pivoting.
    Return (R, pivots): R has the shape of A, pivots is the list of pivot column indices.
    A candidate pivot with |value| <= tol counts as zero; default tol = max(m, n) * eps * max|A|.

    Args:
        A: shape (3, N), where N can be any size

    Returns:
        ((3, N), (2,))
    """
    raise NotImplementedError


def rank(A: ArrayLike, tol: float = None) -> int:
    """Number of pivots of rref(A, tol).

    Args:
        A: shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def null_space_basis(A: ArrayLike, tol: float = None) -> NDArray[np.float64]:
    """Special solutions: one column per free variable, with a 1 in that free variable, 0 in the
    other free variables and the pivot variables solved from R. Shape (n, n - rank).

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def column_space_basis(A: NDArray[np.float64], tol=None) -> NDArray[np.float64]:
    """The pivot columns of the ORIGINAL A, shape (m, rank).

    Args:
        A: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError
