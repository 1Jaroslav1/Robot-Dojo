import numpy as np

# Only M11 and M12 depend on q2. With h = m2 l1 l2 sin q2:
# dM/dq2 = [[-2h, -h], [-h, 0]],  dM/dq1 = 0.
# Christoffel:  C = [[-h qd2, -h (qd1 + qd2)], [h qd1, 0]]


def C_2r(q, qd, m1, m2, l1, l2):
    h = m2 * l1 * l2 * np.sin(q[1])
    return np.array([[-h * qd[1], -h * (qd[0] + qd[1])], [h * qd[0], 0.0]])


def Mdot_2r(q, qd, m1, m2, l1, l2):
    h = m2 * l1 * l2 * np.sin(q[1])
    return np.array([[-2 * h * qd[1], -h * qd[1]], [-h * qd[1], 0.0]])


def skew_residual(q, qd, m1, m2, l1, l2):
    N = Mdot_2r(q, qd, m1, m2, l1, l2) - 2 * C_2r(q, qd, m1, m2, l1, l2)
    return float(np.max(np.abs(N + N.T)))
