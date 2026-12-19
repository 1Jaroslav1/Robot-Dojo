import numpy as np


def make_T(C, r):
    T = np.eye(4)
    T[:3, :3] = C
    T[:3, 3] = r
    return T


def transform_point(T, p):
    T = np.asarray(T, float)
    return T[:3, :3] @ np.asarray(p, float) + T[:3, 3]
