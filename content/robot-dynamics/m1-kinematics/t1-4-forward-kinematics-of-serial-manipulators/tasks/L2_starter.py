from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def fk_3r(q: ArrayLike, lengths: ArrayLike) -> NDArray[np.float64]:
    """Return [x, y, phi] of a planar 3R arm.

    Args:
        q: shape (3,)
        lengths: shape (3,)

    Returns:
        shape (3,)
    """
    q1, q2, q3 = q
    l1, l2, l3 = lengths
    # TODO: only the first two links are summed and phi is missing
    x = l1 * np.cos(q1) + l2 * np.cos(q1 + q2)
    y = l1 * np.sin(q1) + l2 * np.sin(q1 + q2)
    return np.array([x, y, 0.0])
