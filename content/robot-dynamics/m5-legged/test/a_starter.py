from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

def _d(phi):
    """Unit vector of a segment at absolute angle phi (phi = 0 points straight down)."""
    return np.array([np.sin(phi), -np.cos(phi)])

def _rot(th):
    c, s = np.cos(th), np.sin(th)
    return np.array([[c, -s], [s, c]])

def _perp(v):
    """Rotate a planar (x, z) vector by +90 degrees: d/dphi of R(phi) v."""
    return np.array([-v[1], v[0]])


def contact_jacobian(q: NDArray[np.float64], model: dict) -> NDArray[np.float64]:
    """(2 * n_legs, 3 + n_legs * n_links) stacked foot Jacobian.

    Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError("contact_jacobian")
