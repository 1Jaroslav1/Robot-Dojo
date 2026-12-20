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


def nullspace_basis(J: NDArray[np.float64], tol: float = 1e-9) -> NDArray[np.float64]:
    """Orthonormal basis N (n, n - rank J) of the null space of J (use the SVD).

    Args:
        J: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError("nullspace_basis")


def joint_rates_for_base_motion(
    q: NDArray[np.float64],
    model: dict,
    v_base: ArrayLike,
) -> NDArray[np.float64]:
    """Full velocity u (11,) with u[:3] = v_base and J_c u = 0 (all four feet fixed).

    Args:
        q: shape (N,), where N can be any size
        v_base: shape (3,)

    Returns:
        shape (N,), where N can be any size
    """
    # TODO: build J_c (L2), split it into base and joint columns, solve for the joint rates
    raise NotImplementedError("joint_rates_for_base_motion")
