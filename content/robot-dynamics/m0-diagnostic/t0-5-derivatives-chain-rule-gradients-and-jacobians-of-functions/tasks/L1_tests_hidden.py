import numpy as np


def _traj(t, a, w, b):
    """Test trajectory q(t) = a sin(w t) + b with exact derivatives."""
    return a * np.sin(w * t) + b, a * w * np.cos(w * t), -a * w * w * np.sin(w * t)


def test_sin_sum_example():
    close(d_sin_sum_dt(np.pi / 6, np.pi / 6, 1.0, 2.0), 1.5, 1e-12)


def test_cos2_against_trajectory():
    rng = np.random.default_rng(501)
    h = 1e-5
    for _ in range(20):
        a, w, b, t = rng.uniform(0.2, 2.0), rng.uniform(0.5, 3.0), rng.uniform(-3, 3), rng.uniform(0, 5)
        q, qd, _ = _traj(t, a, w, b)
        num = (np.cos(_traj(t + h, a, w, b)[0]) ** 2 - np.cos(_traj(t - h, a, w, b)[0]) ** 2) / (2 * h)
        close(d_cos2_dt(q, qd), num, 1e-8)


def test_cos2_known_values():
    close(d_cos2_dt(np.pi / 4, 2.0), -2.0, 1e-12)
    close(d_cos2_dt(0.0, 5.0), 0.0, 1e-12)
    close(d_cos2_dt(1.0, 0.0), 0.0, 1e-12)


def test_sin_sum_against_trajectory():
    rng = np.random.default_rng(502)
    h = 1e-5
    for _ in range(20):
        p1 = rng.uniform(0.2, 2.0, size=3)
        p2 = rng.uniform(0.2, 2.0, size=3)
        t = rng.uniform(0, 5)
        q1, qd1, _ = _traj(t, *p1)
        q2, qd2, _ = _traj(t, *p2)
        g = lambda s: np.sin(_traj(s, *p1)[0] + _traj(s, *p2)[0])
        close(d_sin_sum_dt(q1, q2, qd1, qd2), (g(t + h) - g(t - h)) / (2 * h), 1e-8)


def test_second_derivative_needs_product_rule():
    rng = np.random.default_rng(503)
    h = 1e-4
    for _ in range(20):
        a, w, b, t = rng.uniform(0.2, 2.0), rng.uniform(0.5, 3.0), rng.uniform(-3, 3), rng.uniform(0, 5)
        q, qd, qdd = _traj(t, a, w, b)
        g = lambda s: np.sin(_traj(s, a, w, b)[0])
        num = (g(t + h) - 2 * g(t) + g(t - h)) / h**2
        close(dd_sin_dt2(q, qd, qdd), num, 1e-5)
    # constant velocity still gives a nonzero second derivative
    close(dd_sin_dt2(np.pi / 2, 2.0, 0.0), -4.0, 1e-12)


def test_gradient_random_points():
    rng = np.random.default_rng(504)
    h = 1e-6
    f = lambda x, y: x * x * y + np.sin(y)
    for _ in range(20):
        x, y = rng.uniform(-3, 3, size=2)
        num = [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]
        g = np.asarray(grad_f(x, y), float)
        assert g.shape == (2,), "grad_f must return 2 numbers"
        close(g, num, 1e-7)


def test_vectorised_inputs():
    q = np.linspace(-1, 1, 5)
    close(d_cos2_dt(q, np.ones(5)), -np.sin(2 * q), 1e-12)
