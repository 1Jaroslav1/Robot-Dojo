import numpy as np


def _rta_terms(q, qd, m1, m2, l, g=9.81):
    c, s = np.cos(q[1]), np.sin(q[1])
    M = np.array([[m1 + m2, m2 * l * c], [m2 * l * c, m2 * l * l]])
    b = np.array([-m2 * l * s * qd[1] ** 2, 0.0])
    gv = np.array([(m1 + m2) * g, m2 * g * l * c])
    return M, b, gv


def test_terms_on_random_states():
    rng = np.random.default_rng(301)
    for _ in range(8):
        q = np.array([rng.uniform(-1, 1), rng.uniform(-np.pi, np.pi)]); qd = rng.uniform(-3, 3, 2)
        m1, m2, l = rng.uniform(0.2, 3, 3)
        M, b, gv = _rta_terms(q, qd, m1, m2, l)
        close(M_pr(q, m1, m2, l), M, 1e-10)
        close(b_pr(q, qd, m1, m2, l), b, 1e-10)
        close(g_pr(q, m1, m2, l), gv, 1e-10)


def test_gravity_does_not_depend_on_height():
    a = np.asarray(g_pr([0.0, 0.4], 1.0, 0.5, 0.3), float); b = np.asarray(g_pr([2.5, 0.4], 1.0, 0.5, 0.3), float)
    close(a, b, 1e-12)


def test_custom_gravity():
    close(g_pr([0.0, 0.0], 1.0, 1.0, 1.0, g=1.0), [2.0, 1.0], 1e-12)
