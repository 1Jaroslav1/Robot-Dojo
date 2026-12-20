from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike


def det_jacobian_2r(q: ArrayLike, l1: float, l2: float) -> float:
    """Simplified closed-form det J of a planar 2R arm.

    Args:
        q: shape (2,)
    """
    # TODO
    raise NotImplementedError


SINGULAR_Q2 = []  # TODO: all q2 in [0, 2*pi) with det J = 0
