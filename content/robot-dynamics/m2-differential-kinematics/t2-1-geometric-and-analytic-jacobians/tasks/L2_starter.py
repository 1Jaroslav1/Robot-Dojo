from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def dh_transform(theta, d, a, alpha):
    """Classic DH link transform Rz(theta) Tz(d) Tx(a) Rx(alpha)."""
    ct, st, ca, sa = np.cos(theta), np.sin(theta), np.cos(alpha), np.sin(alpha)
    return np.array([[ct, -st * ca, st * sa, a * ct],
                     [st, ct * ca, -ct * sa, a * st],
                     [0.0, sa, ca, d],
                     [0.0, 0.0, 0.0, 1.0]])


def fk_dh(dh: ArrayLike, q: NDArray[np.float64], joint_types: str = None) -> NDArray[np.float64]:
    """T_0E for DH rows (theta0, d, a, alpha).

    Args:
        dh: shape (N, 4), where N can be any size
        q: shape (N,), where N can be any size

    Returns:
        shape (4, 4)
    """
    # TODO
    raise NotImplementedError


def geometric_jacobian(dh: ArrayLike, q: ArrayLike, joint_types: str = None) -> NDArray[np.float64]:
    """6 x n world-frame Jacobian [J_P; J_R].

    Args:
        dh: shape (N, 4), where N can be any size
        q: shape (N,), where N can be any size

    Returns:
        shape (6, N), where N can be any size
    """
    # TODO: column i uses the z axis and origin of frame i-1
    raise NotImplementedError


def fd_jacobian(
    dh: ArrayLike,
    q: ArrayLike,
    joint_types: str = None,
    h: float = 1e-6,
) -> NDArray[np.float64]:
    """Central finite-difference Jacobian of fk_dh.

    Args:
        dh: shape (N, 4), where N can be any size
        q: shape (N,), where N can be any size

    Returns:
        shape (6, N), where N can be any size
    """
    # TODO
    raise NotImplementedError
