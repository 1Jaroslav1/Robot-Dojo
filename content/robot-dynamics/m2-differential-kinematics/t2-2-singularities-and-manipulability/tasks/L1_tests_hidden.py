import numpy as np


def _t_J(q, l1, l2):
    s1, c1, s12, c12 = np.sin(q[0]), np.cos(q[0]), np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def test_matches_numeric_determinant():
    rng = np.random.default_rng(41)
    for _ in range(25):
        q = rng.uniform(-np.pi, np.pi, 2)
        l1, l2 = rng.uniform(0.1, 2.0, 2)
        assert abs(det_jacobian_2r(q, l1, l2) - np.linalg.det(_t_J(q, l1, l2))) < 1e-9


def test_independent_of_q1():
    vals = [det_jacobian_2r((q1, 0.8), 0.7, 0.4) for q1 in np.linspace(-3, 3, 7)]
    assert np.ptp(vals) < 1e-12, "det J must not depend on q1"


def test_plan_formula_value():
    assert abs(det_jacobian_2r((0.3, 0.5), 2.0, 0.5) - 1.0 * np.sin(0.5)) < 1e-12


def test_singular_q2_list():
    got = sorted(float(v) % (2 * np.pi) for v in SINGULAR_Q2)
    close(got, [0.0, np.pi], 1e-9)
