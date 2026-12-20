from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def inverse_jacobian_2r(q: ArrayLike, l1: float = 1.0, l2: float = 1.0) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    # TODO: closed-form inverse; ValueError at a singularity
    raise NotImplementedError


JINV_GIVEN = None  # TODO
