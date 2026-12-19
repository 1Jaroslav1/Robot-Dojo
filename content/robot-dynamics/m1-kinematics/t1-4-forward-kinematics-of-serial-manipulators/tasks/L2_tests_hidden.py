import numpy as np


def _T(theta, l):
    c, s = np.cos(theta), np.sin(theta)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]]) @ np.array([[1, 0, l], [0, 1, 0], [0, 0, 1.0]])


def _ref(q, ls):
    T = np.eye(3)
    for qi, li in zip(q, ls):
        T = T @ _T(qi, li)
    return T[0, 2], T[1, 2], np.arctan2(T[1, 0], T[0, 0])


def _check(q, ls):
    p = np.asarray(fk_3r(q, ls), float)
    close(p.shape, (3,), 0)
    x, y, phi = _ref(q, ls)
    close(p[:2], [x, y], 1e-12)
    close([np.cos(p[2]), np.sin(p[2])], [np.cos(phi), np.sin(phi)], 1e-12)


def test_example():
    _check([0.0, np.pi / 2, np.pi / 2], [1.0, 1.0, 1.0])
    p = np.asarray(fk_3r([0.0, np.pi / 2, np.pi / 2], [1.0, 1.0, 1.0]), float)
    close(p[:2], [0.0, 1.0], 1e-12)


def test_stretched():
    p = np.asarray(fk_3r([0.0, 0.0, 0.0], [0.5, 0.4, 0.3]), float)
    close(p[:2], [1.2, 0.0], 1e-12)
    close([np.cos(p[2]), np.sin(p[2])], [1.0, 0.0], 1e-12)


def test_orientation_only_joint():
    a = np.asarray(fk_3r([0.2, 0.3, 0.0], [1.0, 1.0, 0.5]), float)
    b = np.asarray(fk_3r([0.2, 0.3, 1.0], [1.0, 1.0, 0.5]), float)
    close(np.sin(b[2] - a[2]), np.sin(1.0), 1e-12)


def test_reduces_to_2r():
    q = [0.7, -1.2, 0.4]
    p = np.asarray(fk_3r(q, [1.0, 0.8, 0.0]), float)
    close(p[:2], [np.cos(0.7) + 0.8 * np.cos(-0.5), np.sin(0.7) + 0.8 * np.sin(-0.5)], 1e-12)


def test_random():
    rng = np.random.default_rng(141)
    for q, ls in zip(rng.uniform(-np.pi, np.pi, (25, 3)), rng.uniform(0.1, 1.5, (25, 3))):
        _check(q, ls)
