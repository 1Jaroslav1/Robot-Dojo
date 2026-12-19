import numpy as np


def inv_T(T):
    T = np.asarray(T, float)
    C, r = T[:3, :3], T[:3, 3]
    out = np.eye(4)
    out[:3, :3] = C.T
    out[:3, 3] = -C.T @ r
    return out
