from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

G = 9.81

# p is a dict with keys m1, m2, l1, lc1, lc2, I1, I2 (masses, first link length,
# centre-of-mass distances from each joint, inertias about each link's own CoM).
# q1 is measured from the +x axis, q2 relative to link 1; gravity acts along -y.


def mass_matrix(q: NDArray[np.float64], p: dict) -> NDArray[np.float64]:
    """M(q), shape (2, 2).

    Args:
        q: shape (2,)

    Returns:
        shape (2, 2)
    """
    raise NotImplementedError


def coriolis_centrifugal(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    p: dict,
) -> NDArray[np.float64]:
    """b(q, dq), shape (2,).

    Args:
        q: shape (2,)
        dq: shape (2,)

    Returns:
        shape (2,)
    """
    raise NotImplementedError


def gravity(q: NDArray[np.float64], p: dict) -> NDArray[np.float64]:
    """g(q), shape (2,), so that M ddq + b + g = tau.

    Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    raise NotImplementedError
