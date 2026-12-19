import numpy as np


def point_line_distance(p, a, d):
    """Distance from point p to the infinite line {a + s d}. Raise ValueError if d is the zero vector."""
    raise NotImplementedError


def line_line_closest(a1, d1, a2, d2, tol=1e-12):
    """Shortest distance between the lines {a1 + s d1} and {a2 + t d2}.

    Return (dist, p1, p2): p1 on line 1, p2 on line 2, |p1 - p2| = dist.
    Lines count as parallel when |d1 x d2| <= tol * |d1| * |d2|; then return p1 = a1 and
    p2 = the foot of the perpendicular from a1 onto line 2.
    Raise ValueError if d1 or d2 is the zero vector.
    """
    raise NotImplementedError
