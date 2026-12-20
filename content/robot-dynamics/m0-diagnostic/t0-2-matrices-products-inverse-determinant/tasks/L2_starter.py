from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def det3(A: ArrayLike) -> float:
    """Determinant of a 3x3 matrix by cofactor expansion along the first row.

    Args:
        A: shape (3, 3)
    """
    raise NotImplementedError


def adjugate3(A: ArrayLike) -> NDArray[np.float64]:
    """Adjugate (transpose of the cofactor matrix) of a 3x3 matrix. Defined for singular A too.

    Args:
        A: shape (3, 3)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def inv3(A: NDArray[np.float64], rtol: float = 1e-12) -> NDArray[np.float64]:
    """Inverse of a 3x3 matrix as adj(A) / det(A).
    Raise ValueError when |det A| <= rtol * ||A||_max ** 3 (singular or numerically singular).

    Args:
        A: shape (3, 3)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError
