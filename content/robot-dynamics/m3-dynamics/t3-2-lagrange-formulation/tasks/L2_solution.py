import numpy as np

# T = 1/2 m1 |v1|^2 + 1/2 m2 |v2|^2,  U = m1 g y1 + m2 g y2 (gravity along -y)
# Lagrange gives M as in the statement, b = C(q, qd) qd with h = m2 l1 l2 sin q2, and g = dU/dq.


def M_2r(q, m1, m2, l1, l2):
    c2 = np.cos(q[1])
    m12 = m2 * l2 ** 2 + m2 * l1 * l2 * c2
    return np.array([[(m1 + m2) * l1 ** 2 + m2 * l2 ** 2 + 2 * m2 * l1 * l2 * c2, m12],
                     [m12, m2 * l2 ** 2]])


def b_2r(q, qd, m1, m2, l1, l2):
    h = m2 * l1 * l2 * np.sin(q[1])
    return np.array([-h * (2 * qd[0] * qd[1] + qd[1] ** 2), h * qd[0] ** 2])


def g_2r(q, m1, m2, l1, l2, g=9.81):
    c1, c12 = np.cos(q[0]), np.cos(q[0] + q[1])
    return np.array([(m1 + m2) * g * l1 * c1 + m2 * g * l2 * c12, m2 * g * l2 * c12])
