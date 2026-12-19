import numpy as np

L1, L2 = 0.6, 0.5


def fk_2r(q):
    return np.array([L1 * np.cos(q[0]) + L2 * np.cos(q[0] + q[1]),
                     L1 * np.sin(q[0]) + L2 * np.sin(q[0] + q[1])])


def jac_2r(q):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-L1 * s1 - L2 * s12, -L2 * s12], [L1 * c1 + L2 * c12, L2 * c12]])


def circle_reference(t, center, radius, period):
    w = 2 * np.pi / period
    c = np.asarray(center, float)
    p = c + radius * np.array([np.cos(w * t), np.sin(w * t)])
    v = radius * w * np.array([-np.sin(w * t), np.cos(w * t)])
    return p, v


def track_step(q, p_d, v_d, K):
    return np.linalg.solve(jac_2r(q), np.asarray(v_d, float) + K * (np.asarray(p_d, float) - fk_2r(q)))
