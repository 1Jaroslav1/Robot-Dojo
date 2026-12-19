import numpy as np

_T_AB = np.array([[0.0, 0, 1, 1], [0, 1, 0, 2], [-1, 0, 0, 3], [0, 0, 0, 1]])


def _rand_T(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q @ np.diag(np.sign(np.diag(R)))
    if np.linalg.det(Q) < 0:
        Q[:, 0] *= -1
    T = np.eye(4)
    T[:3, :3], T[:3, 3] = Q, rng.normal(size=3)
    return T


def _forbidden(*a, **k):
    raise AssertionError("use the closed form; numeric inversion is not allowed")


def _guard(fn):
    saved = (np.linalg.inv, np.linalg.pinv, np.linalg.solve)
    np.linalg.inv = np.linalg.pinv = np.linalg.solve = _forbidden
    try:
        return fn()
    finally:
        np.linalg.inv, np.linalg.pinv, np.linalg.solve = saved


def test_given_inverse():
    expected = np.array([[0.0, 0, -1, 3], [0, 1, 0, -2], [1, 0, 0, -1], [0, 0, 0, 1]])
    close(_guard(lambda: inv_T(_T_AB)), expected, 1e-12)


def test_given_point():
    close(_guard(lambda: point_in_B(_T_AB, [2.0, 2.0, 2.0])), [1.0, 0.0, 1.0], 1e-12)
    close(_guard(lambda: point_in_B(_T_AB, [1.0, 2.0, 3.0])), [0.0, 0.0, 0.0], 1e-12)


def test_random_inverse():
    rng = np.random.default_rng(191)
    for _ in range(10):
        T = _rand_T(rng)
        Ti = np.asarray(_guard(lambda: inv_T(T)), float)
        close(T @ Ti, np.eye(4), 1e-12)
        close(Ti[3], [0, 0, 0, 1], 0)


def test_random_points():
    rng = np.random.default_rng(192)
    for _ in range(10):
        T, p = _rand_T(rng), rng.normal(size=3)
        pB = np.asarray(_guard(lambda: point_in_B(T, p)), float)
        close(pB.shape, (3,), 0)
        close(T[:3, :3] @ pB + T[:3, 3], p, 1e-12)
