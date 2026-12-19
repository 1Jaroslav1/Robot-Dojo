import numpy as np


def skew(w):
    """3x3 matrix [w]x with skew(w) @ v == np.cross(w, v)."""
    raise NotImplementedError


def vee(S):
    """Inverse of skew: return w from a skew-symmetric 3x3 matrix."""
    raise NotImplementedError
