import numpy as np


def velocity_ellipsoid(J):
    # TODO: SVD of J
    return np.ones(2), np.eye(2)


def force_ellipsoid(J):
    # TODO: same axes, reciprocal radii, sorted descending
    return np.ones(2), np.eye(2)
