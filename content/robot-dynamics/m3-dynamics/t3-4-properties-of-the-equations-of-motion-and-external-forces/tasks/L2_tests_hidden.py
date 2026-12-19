import numpy as np


def _r34l2_M(q, m1, m2, l1, l2):
    c2 = np.cos(q[1])
    return np.array([[(m1 + m2) * l1 ** 2 + m2 * l2 ** 2 + 2 * m2 * l1 * l2 * c2, m2 * l2 ** 2 + m2 * l1 * l2 * c2],
                     [m2 * l2 ** 2 + m2 * l1 * l2 * c2, m2 * l2 ** 2]])


def _r34l2_states(seed, n=6):
    rng = np.random.default_rng(seed)
    return [(rng.uniform(-np.pi, np.pi, 2), rng.uniform(-3, 3, 2), *rng.uniform(0.3, 3, 2), *rng.uniform(0.2, 1.2, 2))
            for _ in range(n)]


def test_C_times_qd_is_b():
    for q, qd, m1, m2, l1, l2 in _r34l2_states(151):
        h = m2 * l1 * l2 * np.sin(q[1])
        b = np.array([-h * (2 * qd[0] * qd[1] + qd[1] ** 2), h * qd[0] ** 2])
        close(np.asarray(C_2r(q, qd, m1, m2, l1, l2), float) @ qd, b, 1e-10)


def test_Mdot_matches_finite_difference():
    for q, qd, m1, m2, l1, l2 in _r34l2_states(152):
        e = 1e-6
        fd = (_r34l2_M(q + e * qd, m1, m2, l1, l2) - _r34l2_M(q - e * qd, m1, m2, l1, l2)) / (2 * e)
        close(Mdot_2r(q, qd, m1, m2, l1, l2), fd, 1e-7)


def test_Mdot_minus_2C_is_skew():
    rng = np.random.default_rng(153)
    for q, qd, m1, m2, l1, l2 in _r34l2_states(154):
        N = np.asarray(Mdot_2r(q, qd, m1, m2, l1, l2), float) - 2 * np.asarray(C_2r(q, qd, m1, m2, l1, l2), float)
        close(N + N.T, np.zeros((2, 2)), 1e-10)
        z = rng.normal(size=2)
        close(z @ N @ z, 0.0, 1e-10)
        assert skew_residual(q, qd, m1, m2, l1, l2) < 1e-10


def test_C_is_christoffel():
    for q, qd, m1, m2, l1, l2 in _r34l2_states(155):
        h = m2 * l1 * l2 * np.sin(q[1])
        close(C_2r(q, qd, m1, m2, l1, l2), [[-h * qd[1], -h * (qd[0] + qd[1])], [h * qd[0], 0.0]], 1e-10)
