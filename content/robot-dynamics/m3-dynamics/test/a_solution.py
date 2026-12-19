import numpy as np

# r2 = (l cos q2, q1 + l sin q2),  v2 = (-l s q2d, q1d + l c q2d)
# T = 1/2 m1 q1d^2 + 1/2 m2 (q1d^2 + 2 l c q1d q2d + l^2 q2d^2)
# U = m1 g q1 + m2 g (q1 + l s)
# q1: (m1 + m2) q1dd + m2 l c q2dd - m2 l s q2d^2 + (m1 + m2) g = F
# q2: m2 l c q1dd + m2 l^2 q2dd + m2 g l c = tau2


def M_pr(q, m1, m2, l):
    c = np.cos(q[1])
    return np.array([[m1 + m2, m2 * l * c], [m2 * l * c, m2 * l * l]])


def b_pr(q, qd, m1, m2, l):
    return np.array([-m2 * l * np.sin(q[1]) * qd[1] ** 2, 0.0])


def g_pr(q, m1, m2, l, g=9.81):
    return np.array([(m1 + m2) * g, m2 * g * l * np.cos(q[1])])
