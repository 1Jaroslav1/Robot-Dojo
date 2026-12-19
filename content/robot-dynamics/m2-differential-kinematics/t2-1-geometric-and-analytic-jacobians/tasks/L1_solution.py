import numpy as np


def jacobian_2r(q, l1=1.0, l2=1.0):
    q1, q2 = q
    s1, c1 = np.sin(q1), np.cos(q1)
    s12, c12 = np.sin(q1 + q2), np.cos(q1 + q2)
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12],
                     [l1 * c1 + l2 * c12, l2 * c12]])


J_GIVEN = jacobian_2r((0.0, np.pi / 2))
