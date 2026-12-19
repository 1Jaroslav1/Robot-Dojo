import numpy as np


def rotate_inertia(C_AB, I_B):
    C = np.asarray(C_AB, dtype=float)
    return C @ np.asarray(I_B, dtype=float) @ C.T


def shift_inertia(I_com, m, r):
    r = np.asarray(r, dtype=float)
    return np.asarray(I_com, dtype=float) + m * (r @ r * np.eye(3) - np.outer(r, r))


def inertia_about_point(I_com_B, m, C_AB, r_A):
    return shift_inertia(rotate_inertia(C_AB, I_com_B), m, r_A)
