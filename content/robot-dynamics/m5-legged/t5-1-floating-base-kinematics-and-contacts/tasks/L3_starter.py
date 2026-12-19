import numpy as np

def _d(phi):
    """Unit vector of a segment at absolute angle phi (phi = 0 points straight down)."""
    return np.array([np.sin(phi), -np.cos(phi)])

def _rot(th):
    c, s = np.cos(th), np.sin(th)
    return np.array([[c, -s], [s, c]])

def _perp(v):
    """Rotate a planar (x, z) vector by +90 degrees: d/dphi of R(phi) v."""
    return np.array([-v[1], v[0]])


def nullspace_basis(J, tol=1e-9):
    """Orthonormal basis N (n, n - rank J) of the null space of J (use the SVD)."""
    # TODO
    raise NotImplementedError("nullspace_basis")


def joint_rates_for_base_motion(q, model, v_base):
    """Full velocity u (11,) with u[:3] = v_base and J_c u = 0 (all four feet fixed)."""
    # TODO: build J_c (L2), split it into base and joint columns, solve for the joint rates
    raise NotImplementedError("joint_rates_for_base_motion")
