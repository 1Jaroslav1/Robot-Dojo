from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def euler_zyx_to_quat(z: float, y: float, x: float) -> NDArray[np.float64]:
    """Unit quaternion (w, x, y, z), w >= 0, of Rz(z) @ Ry(y) @ Rx(x). Angles in radians.

    Returns:
        shape (4,)
    """
    raise NotImplementedError
