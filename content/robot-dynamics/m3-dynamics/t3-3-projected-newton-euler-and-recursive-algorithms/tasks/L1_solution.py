import numpy as np


def link_jacobians_2r(q, l1, l2):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    J1 = np.array([[-l1 * s1, 0.0], [l1 * c1, 0.0]])
    J2 = np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])
    return J1, J2


def M_jacobian_sum(q, m1, m2, l1, l2):
    J1, J2 = link_jacobians_2r(q, l1, l2)
    return m1 * J1.T @ J1 + m2 * J2.T @ J2
