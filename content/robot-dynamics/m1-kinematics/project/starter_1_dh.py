import numpy as np


def dh_transform(a, alpha, d, theta):
    """Classic DH transform from frame i-1 to frame i:
    Rot_z(theta) @ Trans_z(d) @ Trans_x(a) @ Rot_x(alpha), as a 4x4 numpy array."""
    raise NotImplementedError
