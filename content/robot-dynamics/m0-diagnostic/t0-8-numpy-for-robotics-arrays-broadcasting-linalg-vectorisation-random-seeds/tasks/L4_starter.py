import numpy as np


def fk_3r_batch(Q, L):
    """(N, 3) joint angles, (3,) link lengths -> (N, 3) rows (x, y, phi). No loops."""
    raise NotImplementedError


def joint_positions_batch(Q, L):
    """(N, 3) -> (N, 4, 2): base, elbow, wrist, tip. No loops."""
    raise NotImplementedError


def jacobian_3r_batch(Q, L):
    """(N, 3) -> (N, 3, 3) analytic Jacobian of (x, y, phi). No loops."""
    raise NotImplementedError


def fd_jacobian_batch(Q, L, h=1e-6):
    """(N, 3) -> (N, 3, 3) central-difference Jacobian, 6 calls of fk_3r_batch."""
    raise NotImplementedError
