import numpy as np


def rotmat_to_quat_robust(C):
    """Unit quaternion (w, x, y, z), w >= 0, from rotation matrix C.

    This is the naive method. It breaks near 180 degrees: replace it with Shepperd's method.
    """
    C = np.asarray(C, float)
    w = 0.5 * np.sqrt(1.0 + np.trace(C))
    x = (C[2, 1] - C[1, 2]) / (4 * w)
    y = (C[0, 2] - C[2, 0]) / (4 * w)
    z = (C[1, 0] - C[0, 1]) / (4 * w)
    return np.array([w, x, y, z])
