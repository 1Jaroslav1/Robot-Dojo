import numpy as np


def _rand_T(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q @ np.diag(np.sign(np.diag(R)))
    if np.linalg.det(Q) < 0:
        Q[:, 0] *= -1
    T = np.eye(4)
    T[:3, :3] = Q
    T[:3, 3] = rng.normal(size=3) * 2
    return T


def _forbidden(*a, **k):
    raise AssertionError("use the closed form; numeric inversion is not allowed")


def _no_numeric_inverse(fn):
    saved = (np.linalg.inv, np.linalg.pinv, np.linalg.solve)
    np.linalg.inv = np.linalg.pinv = np.linalg.solve = _forbidden
    try:
        return fn()
    finally:
        np.linalg.inv, np.linalg.pinv, np.linalg.solve = saved


def test_hand_example():
    # C = Rz(90 deg), r = (1, 0, 0): T^-1 has C^T and -C^T r = (0, 1, 0)
    T = np.array([[0.0, -1, 0, 1], [1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]])
    expected = np.array([[0.0, 1, 0, 0], [-1, 0, 0, 1], [0, 0, 1, 0], [0, 0, 0, 1]])
    close(_no_numeric_inverse(lambda: inv_T(T)), expected, 1e-12)


def test_products_are_identity():
    rng = np.random.default_rng(61)
    for _ in range(20):
        T = _rand_T(rng)
        Ti = np.asarray(_no_numeric_inverse(lambda: inv_T(T)), float)
        close(T @ Ti, np.eye(4), 1e-12)
        close(Ti @ T, np.eye(4), 1e-12)


def test_block_layout():
    rng = np.random.default_rng(62)
    T = _rand_T(rng)
    Ti = np.asarray(_no_numeric_inverse(lambda: inv_T(T)), float)
    close(Ti[:3, :3], T[:3, :3].T, 1e-15)
    close(Ti[:3, 3], -T[:3, :3].T @ T[:3, 3], 1e-12)
    close(Ti[3], [0, 0, 0, 1], 0)


def test_double_inverse():
    rng = np.random.default_rng(63)
    T = _rand_T(rng)
    close(_no_numeric_inverse(lambda: inv_T(inv_T(T))), T, 1e-12)


def test_input_not_modified():
    rng = np.random.default_rng(64)
    T = _rand_T(rng)
    T0 = T.copy()
    _no_numeric_inverse(lambda: inv_T(T))
    close(T, T0, 0)
