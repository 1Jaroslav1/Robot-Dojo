from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def fk_3r_batch(Q: NDArray[np.float64], L: NDArray[np.float64]) -> NDArray[np.float64]:
    """(N, 3) joint angles, (3,) link lengths -> (N, 3) rows (x, y, phi). No loops.

    Args:
        Q: shape (N, 3), where N can be any size
        L: shape (3,)

    Returns:
        shape (N, 3), where N can be any size
    """
    raise NotImplementedError


def joint_positions_batch(Q: NDArray[np.float64], L: NDArray[np.float64]) -> NDArray[np.float64]:
    """(N, 3) -> (N, 4, 2): base, elbow, wrist, tip. No loops.

    Args:
        Q: shape (N, 3), where N can be any size
        L: shape (3,)

    Returns:
        shape (N, 4, 2), where N can be any size
    """
    raise NotImplementedError


def jacobian_3r_batch(Q: NDArray[np.float64], L: NDArray[np.float64]) -> NDArray[np.float64]:
    """(N, 3) -> (N, 3, 3) analytic Jacobian of (x, y, phi). No loops.

    Args:
        Q: shape (N, 3), where N can be any size
        L: shape (3,)

    Returns:
        shape (N, 3, 3), where N can be any size
    """
    raise NotImplementedError


def fd_jacobian_batch(
    Q: NDArray[np.float64],
    L: NDArray[np.float64],
    h: float = 1e-6,
) -> NDArray[np.float64]:
    """(N, 3) -> (N, 3, 3) central-difference Jacobian, 6 calls of fk_3r_batch.

    Args:
        Q: shape (N, 3), where N can be any size
        L: shape (3,)

    Returns:
        shape (N, 3, 3), where N can be any size
    """
    raise NotImplementedError
