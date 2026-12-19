import numpy as np


def _t_fk2(q, l1, l2):
    return np.array([l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]), l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])])


def _t_fd(q, l1, l2, h=1e-6):
    J = np.zeros((2, 2))
    for i in range(2):
        d = np.zeros(2)
        d[i] = h
        J[:, i] = (_t_fk2(q + d, l1, l2) - _t_fk2(q - d, l1, l2)) / (2 * h)
    return J


def test_plan_reference_value():
    close(jacobian_2r((0.0, np.pi / 2), 1.0, 1.0), [[-1, -1], [1, 0]], 1e-9)


def test_J_GIVEN_variable():
    assert J_GIVEN is not None, "set J_GIVEN"
    close(J_GIVEN, [[-1, -1], [1, 0]], 1e-6)


def test_shape():
    assert np.asarray(jacobian_2r((0.3, 0.4))).shape == (2, 2)


def test_random_configurations_match_finite_differences():
    rng = np.random.default_rng(21)
    for _ in range(20):
        q = rng.uniform(-np.pi, np.pi, 2)
        l1, l2 = rng.uniform(0.2, 2.0, 2)
        close(jacobian_2r(q, l1, l2), _t_fd(q, l1, l2), 1e-7)


def test_stretched_arm_is_singular():
    J = np.asarray(jacobian_2r((0.7, 0.0), 1.0, 0.5))
    assert abs(np.linalg.det(J)) < 1e-12, "with q2 = 0 the columns must be parallel"
