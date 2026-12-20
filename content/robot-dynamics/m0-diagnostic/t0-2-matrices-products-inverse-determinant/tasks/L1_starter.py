from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def matmul(A: NDArray[np.float64], B: NDArray[np.float64]) -> NDArray[np.float64]:
    """Product of an (m, n) and an (n, p) matrix with the row-times-column rule, written with loops
    (no @, np.dot, np.matmul or np.einsum). Raise ValueError if the inner sizes differ.

    Args:
        A: shape (N, M), where N and M can be any size
        B: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def commutator(A: NDArray[np.float64], B: NDArray[np.float64]) -> NDArray[np.float64]:
    """Return AB - BA for two square matrices of the same size.

    Args:
        A: shape (N, M), where N and M can be any size
        B: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def square_image(M: NDArray[np.float64]) -> NDArray[np.float64]:
    """Images of the unit-square corners (0,0), (1,0), (1,1), (0,1) under the 2x2 map M, as a (4, 2) array.

    Args:
        M: shape (2, 2)

    Returns:
        shape (4, 2)
    """
    raise NotImplementedError


def signed_area(M: ArrayLike) -> float:
    """Signed area of the image of the unit square under the 2x2 map M (shoelace formula on square_image).

    Args:
        M: shape (2, 2)
    """
    raise NotImplementedError
