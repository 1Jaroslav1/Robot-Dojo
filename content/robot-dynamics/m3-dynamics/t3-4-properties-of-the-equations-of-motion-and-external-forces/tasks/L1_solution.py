import numpy as np


def jacobian_2r(q, l1, l2):
    s1, c1 = np.sin(q[0]), np.cos(q[0]); s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def gravity_2r(q, m1, m2, l1, l2, g=9.81):
    c1, c12 = np.cos(q[0]), np.cos(q[0] + q[1])
    return g * np.array([(m1 + m2) * l1 * c1 + m2 * l2 * c12, m2 * l2 * c12])


def static_torques(q, F_ext, m1, m2, l1, l2, g=9.81):
    return gravity_2r(q, m1, m2, l1, l2, g) - jacobian_2r(q, l1, l2).T @ np.asarray(F_ext, float)


def holding_torques(q, m1, m2, l1, l2, m_payload, g=9.81):
    return static_torques(q, [0.0, -m_payload * g], m1, m2, l1, l2, g)
