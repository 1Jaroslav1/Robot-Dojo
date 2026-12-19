import numpy as np


def _r33l1_lagrange_M(q, m1, m2, l1, l2):
    c2 = np.cos(q[1])
    return np.array([[(m1 + m2) * l1 ** 2 + m2 * l2 ** 2 + 2 * m2 * l1 * l2 * c2, m2 * l2 ** 2 + m2 * l1 * l2 * c2],
                     [m2 * l2 ** 2 + m2 * l1 * l2 * c2, m2 * l2 ** 2]])


def test_jacobians_random():
    rng = np.random.default_rng(101)
    for _ in range(5):
        q = rng.uniform(-np.pi, np.pi, 2); l1, l2 = rng.uniform(0.2, 1.5, 2)
        s1, c1 = np.sin(q[0]), np.cos(q[0]); s12, c12 = np.sin(q.sum()), np.cos(q.sum())
        J1, J2 = link_jacobians_2r(q, l1, l2)
        close(J1, [[-l1 * s1, 0.0], [l1 * c1, 0.0]], 1e-12)
        close(J2, [[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]], 1e-12)


def test_jacobian_sum_equals_lagrange():
    rng = np.random.default_rng(102)
    for _ in range(8):
        q = rng.uniform(-np.pi, np.pi, 2); m1, m2 = rng.uniform(0.2, 4, 2); l1, l2 = rng.uniform(0.2, 1.5, 2)
        close(M_jacobian_sum(q, m1, m2, l1, l2), _r33l1_lagrange_M(q, m1, m2, l1, l2), 1e-10)
