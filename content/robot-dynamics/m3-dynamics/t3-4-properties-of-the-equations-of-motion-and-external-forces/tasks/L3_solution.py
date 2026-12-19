import numpy as np


def velocity_ellipsoid(J):
    U, s, _ = np.linalg.svd(np.asarray(J, float))
    return s, U[:, :len(s)]


def force_ellipsoid(J):
    s, U = velocity_ellipsoid(J)
    return 1.0 / s[::-1], U[:, ::-1]
