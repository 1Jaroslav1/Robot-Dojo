from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray

def _d(phi):
    """Unit vector of a segment at absolute angle phi (phi = 0 points straight down)."""
    return np.array([np.sin(phi), -np.cos(phi)])

def _rot(th):
    c, s = np.cos(th), np.sin(th)
    return np.array([[c, -s], [s, c]])

def _perp(v):
    """Rotate a planar (x, z) vector by +90 degrees: d/dphi of R(phi) v."""
    return np.array([-v[1], v[0]])


def foot_positions(q: NDArray[np.float64], model: dict) -> NDArray[np.float64]:
    """(4, 2) array of world foot positions (x, z), legs LF, RF, LH, RH.

    Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (4, 2)
    """
    # TODO: p_i = base + R(theta) h_i + l1 d(theta + a_i) + l2 d(theta + a_i + b_i)
    raise NotImplementedError("foot_positions")


def contact_jacobian(
    q: NDArray[np.float64],
    model: dict,
    stance: ArrayLike = (0, 1, 2, 3),
) -> NDArray[np.float64]:
    """(2*len(stance), 11) stacked contact Jacobian of the stance feet.

    Args:
        q: shape (N,), where N can be any size
        stance: shape (2,)

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO: columns x, z, theta (base) then (alpha_i, beta_i) for leg i
    raise NotImplementedError("contact_jacobian")
