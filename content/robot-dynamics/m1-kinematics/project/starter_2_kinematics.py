import numpy as np


def fk_all(table, q):
    """[T_00, T_01, ..., T_0n]: every DH frame expressed in the base frame.

    table rows: (a, alpha, d, theta_offset); joint i uses theta_i = q_i + theta_offset_i.
    """
    raise NotImplementedError


def fk(table, q):
    """End-effector pose T_0n (4x4)."""
    return fk_all(table, q)[-1]


def rotation_error(C, C_ref):
    """Angle (rad) of C_ref^T @ C. Use atan2, not arccos."""
    raise NotImplementedError


def pose_error(T, T_ref):
    """(position error in m, rotation error in rad) between two 4x4 poses."""
    raise NotImplementedError
