import numpy as np


def _t_fk(q, l):
    phi = np.cumsum(q)
    return np.array([np.sum(l * np.cos(phi)), np.sum(l * np.sin(phi))])


def _t_J(q, l, h=1e-6):
    n = len(q)
    J = np.zeros((2, n))
    for i in range(n):
        e = np.zeros(n)
        e[i] = h
        J[:, i] = (_t_fk(q + e, l) - _t_fk(q - e, l)) / (2 * h)
    return J


def test_reference_value_2r():
    close(jacobian_dot_planar([0.0, np.pi / 2], [1.0, 0.0], [1.0, 1.0]), [[-1, 0], [-1, -1]], 1e-9)


def test_jacobian_planar():
    rng = np.random.default_rng(31)
    for n in [2, 3, 5]:
        q = rng.uniform(-np.pi, np.pi, n)
        l = rng.uniform(0.2, 1.0, n)
        close(jacobian_planar(q, l), _t_J(q, l), 1e-7)


def test_jdot_matches_finite_difference_along_qdot():
    rng = np.random.default_rng(32)
    h = 1e-6
    for n in [2, 3, 4, 6]:
        for _ in range(3):
            q = rng.uniform(-np.pi, np.pi, n)
            qd = rng.normal(size=n)
            l = rng.uniform(0.2, 1.0, n)
            fd = (np.asarray(jacobian_planar(q + h * qd, l)) - np.asarray(jacobian_planar(q - h * qd, l))) / (2 * h)
            Jd = np.asarray(jacobian_dot_planar(q, qd, l))
            assert Jd.shape == (2, n)
            close(Jd, fd, 1e-6)


def test_acceleration_identity():
    rng = np.random.default_rng(33)
    h = 1e-4
    for _ in range(5):
        q0 = rng.uniform(-np.pi, np.pi, 3)
        qd = rng.normal(size=3)
        qdd = rng.normal(size=3)
        l = np.array([0.5, 0.4, 0.3])
        x = lambda t: _t_fk(q0 + qd * t + 0.5 * qdd * t * t, l)
        acc_fd = (x(h) - 2 * x(0) + x(-h)) / h ** 2
        acc = _t_J(q0, l) @ qdd + np.asarray(jacobian_dot_planar(q0, qd, l)) @ qd
        close(acc, acc_fd, 1e-5)


def test_zero_rate_gives_zero():
    close(jacobian_dot_planar([0.3, -0.2, 0.5], [0, 0, 0], [1, 1, 1]), np.zeros((2, 3)), 1e-12)
