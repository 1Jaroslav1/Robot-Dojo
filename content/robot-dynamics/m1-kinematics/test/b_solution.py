import numpy as np


def inv_T(T):
    T = np.asarray(T, float)
    out = np.eye(4)
    out[:3, :3] = T[:3, :3].T
    out[:3, 3] = -T[:3, :3].T @ T[:3, 3]
    return out


def point_in_B(T_AB, p_A):
    T = inv_T(T_AB)
    return T[:3, :3] @ np.asarray(p_A, float) + T[:3, 3]
