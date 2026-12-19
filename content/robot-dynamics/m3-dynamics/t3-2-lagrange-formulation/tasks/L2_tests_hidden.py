import numpy as np


def _r32l2_model(q, qd, m1, m2, l1, l2, g=9.81):
    c1, s1, c2, s2 = np.cos(q[0]), np.sin(q[0]), np.cos(q[1]), np.sin(q[1])
    c12 = np.cos(q[0] + q[1])
    M = np.array([[(m1 + m2) * l1 ** 2 + m2 * l2 ** 2 + 2 * m2 * l1 * l2 * c2, m2 * l2 ** 2 + m2 * l1 * l2 * c2],
                  [m2 * l2 ** 2 + m2 * l1 * l2 * c2, m2 * l2 ** 2]])
    h = m2 * l1 * l2 * s2
    b = np.array([-h * (2 * qd[0] * qd[1] + qd[1] ** 2), h * qd[0] ** 2])
    gv = np.array([(m1 + m2) * g * l1 * c1 + m2 * g * l2 * c12, m2 * g * l2 * c12])
    return M, b, gv


def _r32l2_states(seed, n=8):
    rng = np.random.default_rng(seed)
    for _ in range(n):
        yield rng.uniform(-np.pi, np.pi, 2), rng.uniform(-3, 3, 2), rng.uniform(0.3, 3, 2), rng.uniform(0.2, 1.5, 2)


def test_terms_match_reference():
    for q, qd, (m1, m2), (l1, l2) in _r32l2_states(71):
        M, b, gv = _r32l2_model(q, qd, m1, m2, l1, l2)
        close(M_2r(q, m1, m2, l1, l2), M, 1e-10)
        close(b_2r(q, qd, m1, m2, l1, l2), b, 1e-10)
        close(g_2r(q, m1, m2, l1, l2), gv, 1e-10)


def test_custom_gravity_argument():
    close(g_2r([0.0, 0.0], 1.0, 1.0, 1.0, 1.0, g=1.0), [3.0, 1.0], 1e-12)


def test_power_balance_from_first_principles():
    # dE/dt computed from point-mass kinematics must equal qd . tau
    for q, qd, (m1, m2), (l1, l2) in _r32l2_states(72, 5):
        tau = np.array([0.7, -1.2])
        M = np.asarray(M_2r(q, m1, m2, l1, l2), float)
        qdd = np.linalg.solve(M, tau - np.asarray(b_2r(q, qd, m1, m2, l1, l2), float) - np.asarray(g_2r(q, m1, m2, l1, l2), float))
        a1, a12 = q[0], q[0] + q[1]; w1, w12 = qd[0], qd[0] + qd[1]; al1, al12 = qdd[0], qdd[0] + qdd[1]
        v1 = l1 * w1 * np.array([-np.sin(a1), np.cos(a1)])
        acc1 = l1 * al1 * np.array([-np.sin(a1), np.cos(a1)]) - l1 * w1 ** 2 * np.array([np.cos(a1), np.sin(a1)])
        v2 = v1 + l2 * w12 * np.array([-np.sin(a12), np.cos(a12)])
        acc2 = acc1 + l2 * al12 * np.array([-np.sin(a12), np.cos(a12)]) - l2 * w12 ** 2 * np.array([np.cos(a12), np.sin(a12)])
        dE = m1 * v1 @ acc1 + m2 * v2 @ acc2 + 9.81 * (m1 * v1[1] + m2 * v2[1])
        close(dE, qd @ tau, 1e-9)
