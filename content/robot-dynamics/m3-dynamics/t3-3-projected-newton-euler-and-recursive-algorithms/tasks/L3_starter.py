import numpy as np


def rnea(table, q, qd, qdd, gvec):
    # TODO: outward pass (w, wd, accelerations), inward pass (forces, moments)
    return np.zeros(len(table))


def crba(table, q):
    # TODO: composite rigid bodies from the tip to the base
    return np.eye(len(table))
