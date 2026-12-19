import numpy as np


def C_2r(q, qd, m1, m2, l1, l2):
    # TODO: Christoffel-symbol Coriolis matrix
    return np.zeros((2, 2))


def Mdot_2r(q, qd, m1, m2, l1, l2):
    return np.zeros((2, 2))  # TODO


def skew_residual(q, qd, m1, m2, l1, l2):
    N = Mdot_2r(q, qd, m1, m2, l1, l2) - 2 * C_2r(q, qd, m1, m2, l1, l2)
    return float(np.max(np.abs(N + N.T)))
