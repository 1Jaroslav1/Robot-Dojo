import numpy as np


def euler_zyx_to_rotmat(chi):
    """chi = (z, y, x) in radians. Return Rz(z) @ Ry(y) @ Rx(x)."""
    raise NotImplementedError


def quat_to_rotmat(q):
    """q = (w, x, y, z), unit, Hamilton. Return the 3x3 rotation matrix."""
    raise NotImplementedError


def rotmat_to_quat(C):
    """Return the unit quaternion (w, x, y, z) of C with w >= 0."""
    raise NotImplementedError
