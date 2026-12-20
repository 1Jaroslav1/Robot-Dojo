from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def rod_end(m: float, L: float) -> float:
    """Inertia of a thin rod about one end (perpendicular axis)."""
    # TODO: integrate r^2 dm from 0 to L
    return 0.0


def box_com(m: float, a: float, b: float, c: float) -> NDArray[np.float64]:
    """3x3 inertia of a solid box (sides a, b, c along x, y, z) about its COM.

    Returns:
        shape (3, 3)
    """
    # TODO
    return np.zeros((3, 3))


def cylinder_com(m: float, r: float, h: float) -> NDArray[np.float64]:
    """3x3 inertia of a solid cylinder (axis z) about its COM.

    Returns:
        shape (3, 3)
    """
    # TODO
    return np.zeros((3, 3))
