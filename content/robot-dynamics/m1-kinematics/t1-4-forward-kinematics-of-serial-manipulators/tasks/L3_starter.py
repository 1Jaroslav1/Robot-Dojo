from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def dh_transform(a: float, alpha: float, d: float, theta: float) -> NDArray[np.float64]:
    """Classic DH: Rot_z(theta) @ Trans_z(d) @ Trans_x(a) @ Rot_x(alpha).

    Returns:
        shape (4, 4)
    """
    raise NotImplementedError


def fk_dh(dh_table: ArrayLike, q: ArrayLike) -> NDArray[np.float64]:
    """dh_table rows: (a, alpha, d, theta_offset). Return the 4x4 T_0E.

    Args:
        dh_table: shape (N, 4), where N can be any size
        q: shape (N,), where N can be any size

    Returns:
        shape (4, 4)
    """
    T = np.eye(4)
    for (a, alpha, d, offset), qi in zip(dh_table, q):
        T = T @ dh_transform(a, alpha, d, qi + offset)
    return T
