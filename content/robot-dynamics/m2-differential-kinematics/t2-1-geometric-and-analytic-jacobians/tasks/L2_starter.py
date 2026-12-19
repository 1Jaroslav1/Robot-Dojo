import numpy as np


def dh_transform(theta, d, a, alpha):
    """Classic DH link transform Rz(theta) Tz(d) Tx(a) Rx(alpha)."""
    ct, st, ca, sa = np.cos(theta), np.sin(theta), np.cos(alpha), np.sin(alpha)
    return np.array([[ct, -st * ca, st * sa, a * ct],
                     [st, ct * ca, -ct * sa, a * st],
                     [0.0, sa, ca, d],
                     [0.0, 0.0, 0.0, 1.0]])


def fk_dh(dh, q, joint_types=None):
    """T_0E for DH rows (theta0, d, a, alpha)."""
    # TODO
    raise NotImplementedError


def geometric_jacobian(dh, q, joint_types=None):
    """6 x n world-frame Jacobian [J_P; J_R]."""
    # TODO: column i uses the z axis and origin of frame i-1
    raise NotImplementedError


def fd_jacobian(dh, q, joint_types=None, h=1e-6):
    """Central finite-difference Jacobian of fk_dh."""
    # TODO
    raise NotImplementedError
