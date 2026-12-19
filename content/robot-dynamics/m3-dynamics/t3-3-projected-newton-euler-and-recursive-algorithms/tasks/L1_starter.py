import numpy as np


def link_jacobians_2r(q, l1, l2):
    # TODO: position Jacobians of the elbow mass and the tip mass
    return np.zeros((2, 2)), np.zeros((2, 2))


def M_jacobian_sum(q, m1, m2, l1, l2):
    J1, J2 = link_jacobians_2r(q, l1, l2)
    # TODO
    return np.eye(2)
