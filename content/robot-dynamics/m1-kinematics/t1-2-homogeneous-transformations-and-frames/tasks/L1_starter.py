import numpy as np


def make_T(C, r):
    """4x4 homogeneous transform [[C, r], [0, 0, 0, 1]]."""
    raise NotImplementedError


def transform_point(T, p):
    """Return T applied to the 3D point p, as a 3-vector."""
    raise NotImplementedError
