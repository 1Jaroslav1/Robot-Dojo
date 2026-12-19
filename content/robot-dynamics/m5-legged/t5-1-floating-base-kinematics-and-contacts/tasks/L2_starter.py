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


def foot_positions(q, model):
    """(4, 2) array of world foot positions (x, z), legs LF, RF, LH, RH."""
    # TODO: p_i = base + R(theta) h_i + l1 d(theta + a_i) + l2 d(theta + a_i + b_i)
    raise NotImplementedError("foot_positions")


def contact_jacobian(q, model, stance=(0, 1, 2, 3)):
    """(2*len(stance), 11) stacked contact Jacobian of the stance feet."""
    # TODO: columns x, z, theta (base) then (alpha_i, beta_i) for leg i
    raise NotImplementedError("contact_jacobian")
