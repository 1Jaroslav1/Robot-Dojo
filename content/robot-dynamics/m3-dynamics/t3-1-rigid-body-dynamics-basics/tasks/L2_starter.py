import numpy as np


def rotate_inertia(C_AB, I_B):
    # TODO: express I_B in frame A
    return np.asarray(I_B, dtype=float)


def shift_inertia(I_com, m, r):
    # TODO: parallel-axis theorem
    return np.asarray(I_com, dtype=float)


def inertia_about_point(I_com_B, m, C_AB, r_A):
    # TODO: rotate, then shift
    return np.asarray(I_com_B, dtype=float)
