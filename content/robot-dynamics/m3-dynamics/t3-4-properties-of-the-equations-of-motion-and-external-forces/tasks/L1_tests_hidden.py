import numpy as np


def _r34l1_ref(q, F, m1, m2, l1, l2, g=9.81):
    s1, c1 = np.sin(q[0]), np.cos(q[0]); s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    J = np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])
    gv = g * np.array([(m1 + m2) * l1 * c1 + m2 * l2 * c12, m2 * l2 * c12])
    return J, gv, gv - J.T @ np.asarray(F, float)


def test_example_value():
    close(holding_torques([0.0, 0.0], 1.0, 1.0, 1.0, 1.0, 1.0), [49.05, 19.62], 1e-9)


def test_random_configurations():
    rng = np.random.default_rng(141)
    for _ in range(6):
        q = rng.uniform(-np.pi, np.pi, 2); m1, m2, mp = rng.uniform(0.2, 3, 3); l1, l2 = rng.uniform(0.2, 1.2, 2)
        F = rng.normal(size=2) * 5
        J, gv, tau = _r34l1_ref(q, F, m1, m2, l1, l2)
        close(jacobian_2r(q, l1, l2), J, 1e-12)
        close(gravity_2r(q, m1, m2, l1, l2), gv, 1e-10)
        close(static_torques(q, F, m1, m2, l1, l2), tau, 1e-10)
        close(holding_torques(q, m1, m2, l1, l2, mp), _r34l1_ref(q, [0.0, -mp * 9.81], m1, m2, l1, l2)[2], 1e-10)


def test_payload_equals_extra_tip_mass():
    # holding a payload m_p is the same as an arm whose tip mass is m2 + m_p
    q = np.array([0.4, -0.9]); m1, m2, mp, l1, l2 = 1.2, 0.7, 1.0, 0.6, 0.5
    close(holding_torques(q, m1, m2, l1, l2, mp), gravity_2r(q, m1, m2 + mp, l1, l2), 1e-10)


def test_vertical_arm_needs_no_torque():
    close(holding_torques([np.pi / 2, 0.0], 1.0, 1.0, 1.0, 1.0, 1.0), [0.0, 0.0], 1e-9)
