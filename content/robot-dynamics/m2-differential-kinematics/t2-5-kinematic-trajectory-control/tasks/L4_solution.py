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
    if t <= 0:
        return 0.0, 0.0
    if t >= T:
        return 1.0, 0.0
    u = t / T
    return 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5, (30 * u ** 2 - 60 * u ** 3 + 30 * u ** 4) / T


def limit_acceleration(qdot_cmd, qdot_prev, a_max, dt):
    qdot_cmd, qdot_prev = np.asarray(qdot_cmd, float), np.asarray(qdot_prev, float)
    d = qdot_cmd - qdot_prev
    ratio = np.max(np.abs(d) / (np.asarray(a_max, float) * dt))
    if ratio > 1.0:
        d = d / ratio
    return qdot_prev + d


def safe_track_step(q, qdot_prev, t, p_a, p_b, T, K, a_max, dt):
    p_a, p_b = np.asarray(p_a, float), np.asarray(p_b, float)
    s, sd = quintic_scaling(t, T)
    p_d = p_a + s * (p_b - p_a)
    v_d = sd * (p_b - p_a)
    cmd = np.linalg.solve(jac_2r(q), v_d + K * (p_d - fk_2r(q)))
    return limit_acceleration(cmd, qdot_prev, a_max, dt)
