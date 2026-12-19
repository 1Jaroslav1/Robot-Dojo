import numpy as np


def fk_2r(q, l1=1.0, l2=1.0):
    return np.array([l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]),
                     l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])])


def jac_2r(q, l1=1.0, l2=1.0):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def pinv_solve(J, xdot):
    # TODO
    raise NotImplementedError


def dls_solve(J, xdot, lam):
    # TODO
    raise NotImplementedError


def track_line_2r(q0, p_start, p_end, T, dt, method, lam=0.0, K=10.0):
    # TODO
    raise NotImplementedError
