import numpy as np


def _R(axis, a):
    c, s = np.cos(a), np.sin(a)
    if axis == "x":
        return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def _exp(w, t):
    w = np.asarray(w, float)
    th = np.linalg.norm(w) * t
    u = w / np.linalg.norm(w)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * K @ K


def _rand_rot(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q @ np.diag(np.sign(np.diag(R)))
    if np.linalg.det(Q) < 0:
        Q[:, 0] *= -1
    return Q


def test_axis_aligned():
    close(rodrigues([0.0, 0.0, 2.0], 0.4), _R("z", 0.8), 1e-12)
    close(rodrigues([-1.5, 0.0, 0.0], 1.0), _R("x", -1.5), 1e-12)


def test_zero_and_tiny_rates():
    close(rodrigues([0.0, 0.0, 0.0], 0.1), np.eye(3), 0)
    R = np.asarray(rodrigues([1e-12, 0.0, 0.0], 1.0), float)
    assert np.all(np.isfinite(R)), "nan for a tiny rotation"
    close(R, _R("x", 1e-12), 1e-15)


def test_random_rodrigues():
    rng = np.random.default_rng(121)
    for w in rng.normal(size=(10, 3)):
        close(rodrigues(w, 0.7), _exp(w, 0.7), 1e-12)


def test_exact_for_constant_omega_large_step():
    rng = np.random.default_rng(122)
    C0 = _rand_rot(rng)
    w = np.array([0.8, -1.1, 2.0])
    close(integrate_expmap(C0, w, 0.25, 40), C0 @ _exp(w, 10.0), 1e-10)


def test_orthogonal_after_many_steps():
    w = np.array([0.3, -0.5, 1.0])
    C = np.asarray(integrate_expmap(np.eye(3), w, 0.01, 1000), float)
    close(C.T @ C, np.eye(3), 1e-12)
    close(np.linalg.det(C), 1.0, 1e-12)
    close(C, _exp(w, 10.0), 1e-10)


def test_right_multiplication_body_rate():
    rng = np.random.default_rng(123)
    C0 = _rand_rot(rng)
    w = rng.normal(size=3)
    close(integrate_expmap(C0, w, 0.1, 1), C0 @ _exp(w, 0.1), 1e-12)
