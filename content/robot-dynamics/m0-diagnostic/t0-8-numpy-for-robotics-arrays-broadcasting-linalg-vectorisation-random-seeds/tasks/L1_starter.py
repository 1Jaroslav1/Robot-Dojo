from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def make_grid() -> NDArray[np.int64]:
    """4x3 integer array with the numbers 0..11, row by row.

    Returns:
        shape (4, 3)
    """
    raise NotImplementedError


def second_column(a: NDArray[np.float64]) -> NDArray[np.float64]:
    """Column 1 of a, as a view.

    Args:
        a: shape (N, M), where N and M can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def transpose(a: NDArray[np.float64]) -> NDArray[np.float64]:
    """Transpose of a, as a view.

    Args:
        a: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    raise NotImplementedError


def rows_0_and_2(a: NDArray[np.float64]) -> NDArray[np.float64]:
    """Rows 0 and 2 of a, by fancy indexing.

    Args:
        a: shape (N, M), where N and M can be any size

    Returns:
        shape (2, N), where N can be any size
    """
    raise NotImplementedError


def copy_report() -> dict:
    """True = the operation makes a copy, False = it returns a view."""
    return {"second_column": True, "transpose": True, "fancy_rows": True, "flatten": True, "ravel_contiguous": True}
