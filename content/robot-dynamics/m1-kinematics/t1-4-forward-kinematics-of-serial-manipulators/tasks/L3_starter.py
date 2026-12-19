import numpy as np


def dh_transform(a, alpha, d, theta):
    """Classic DH: Rot_z(theta) @ Trans_z(d) @ Trans_x(a) @ Rot_x(alpha)."""
    raise NotImplementedError


def fk_dh(dh_table, q):
    """dh_table rows: (a, alpha, d, theta_offset). Return the 4x4 T_0E."""
    T = np.eye(4)
    for (a, alpha, d, offset), qi in zip(dh_table, q):
        T = T @ dh_transform(a, alpha, d, qi + offset)
    return T
