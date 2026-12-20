from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def jacobian_2r(q: ArrayLike, l1: float = 1.0, l2: float = 1.0) -> NDArray[np.float64]:
    """2x2 position Jacobian of a planar 2R arm at q = (q1, q2) [rad].

    Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    q1, q2 = q
    # TODO: differentiate x and y with respect to q1 and q2
    raise NotImplementedError


J_GIVEN = None  # TODO: the Jacobian at q = (0, 90 deg), l1 = l2 = 1
