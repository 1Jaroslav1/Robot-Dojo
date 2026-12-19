import numpy as np


def cross(a, b):
    """Return a x b for 3-vectors a, b, written out component by component (no np.cross)."""
    raise NotImplementedError


def angle(a, b):
    """Angle between a and b in radians, in [0, pi]. Raise ValueError if a or b is the zero vector."""
    raise NotImplementedError


def project(a, b):
    """Vector projection of a onto the direction of b. Raise ValueError if b is the zero vector."""
    raise NotImplementedError


def triangle_area(p, q, r):
    """Area of the triangle with corners p, q, r in 3D."""
    raise NotImplementedError
