import numpy as np


def jacobian_2r(q, l1, l2):
    return np.zeros((2, 2))  # TODO


def gravity_2r(q, m1, m2, l1, l2, g=9.81):
    return np.zeros(2)  # TODO


def static_torques(q, F_ext, m1, m2, l1, l2, g=9.81):
    return np.zeros(2)  # TODO: g(q) - J^T F_ext


def holding_torques(q, m1, m2, l1, l2, m_payload, g=9.81):
    return np.zeros(2)  # TODO
