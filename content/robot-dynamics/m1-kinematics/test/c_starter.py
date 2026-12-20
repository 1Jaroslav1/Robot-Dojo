from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def fk_spatial_3r(q: ArrayLike) -> NDArray[np.float64]:
    """4x4 T_0E = Rz(q1) Tz(0.4) Ry(q2) Tx(0.5) Ty(0.1) Ry(q3) Tx(0.3).

    Args:
        q: shape (3,)

    Returns:
        shape (4, 4)
    """
    raise NotImplementedError
