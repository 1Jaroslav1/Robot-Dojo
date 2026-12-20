from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def rotate_inertia(C_AB: NDArray[np.float64], I_B: NDArray[np.float64]) -> NDArray[np.float64]:
    """Args:
        C_AB: shape (3, 3)
        I_B: shape (3, 3)

    Returns:
        shape (3, 3)
    """
    # TODO: express I_B in frame A
    return np.asarray(I_B, dtype=float)


def shift_inertia(
    I_com: NDArray[np.float64],
    m: float,
    r: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Args:
        I_com: shape (3, 3)
        r: shape (3,)

    Returns:
        shape (3, 3)
    """
    # TODO: parallel-axis theorem
    return np.asarray(I_com, dtype=float)


def inertia_about_point(
    I_com_B: NDArray[np.float64],
    m: float,
    C_AB: NDArray[np.float64],
    r_A: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Args:
        I_com_B: shape (3, 3)
        C_AB: shape (3, 3)
        r_A: shape (3,)

    Returns:
        shape (3, 3)
    """
    # TODO: rotate, then shift
    return np.asarray(I_com_B, dtype=float)
