from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def inv_T(T: NDArray[np.float64]) -> NDArray[np.float64]:
    """Closed-form inverse of a 4x4 homogeneous transform. Do not call np.linalg.inv.

    Args:
        T: shape (4, 4)

    Returns:
        shape (4, 4)
    """
    T = np.asarray(T, float)
    C, r = T[:3, :3], T[:3, 3]
    out = np.eye(4)
    out[:3, :3] = C.T
    # TODO: the translation part is still missing
    return out
