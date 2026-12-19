import numpy as np

L1, L2 = 0.6, 0.5


def fk_2r(q):
    return np.array([L1 * np.cos(q[0]) + L2 * np.cos(q[0] + q[1]),
                     L1 * np.sin(q[0]) + L2 * np.sin(q[0] + q[1])])


def jac_2r(q):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-L1 * s1 - L2 * s12, -L2 * s12], [L1 * c1 + L2 * c12, L2 * c12]])


def quintic_scaling(t, T):
    # TODO: return s, sdot (clamped outside [0, T])
    raise NotImplementedError


def limit_acceleration(qdot_cmd, qdot_prev, a_max, dt):
    # TODO
    raise NotImplementedError


def safe_track_step(q, qdot_prev, t, p_a, p_b, T, K, a_max, dt):
    # TODO
    raise NotImplementedError
