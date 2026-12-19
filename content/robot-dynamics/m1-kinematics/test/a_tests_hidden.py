import numpy as np


def _R(axis, a):
    c, s = np.cos(a), np.sin(a)
    if axis == "x":
        return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)
    if axis == "y":
        return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], float)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def _q2R(q):
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def test_given_angles():
    z, y, x = np.radians([30.0, 20.0, 10.0])
    close(euler_zyx_to_quat(z, y, x), [0.95154852, 0.03813458, 0.18930786, 0.23929834], 1e-8)
    q = np.asarray(euler_zyx_to_quat(z, y, x), float)
    close(_q2R(q), _R("z", z) @ _R("y", y) @ _R("x", x), 1e-12)


def test_single_axes():
    a = 0.8
    close(euler_zyx_to_quat(a, 0, 0), [np.cos(a / 2), 0, 0, np.sin(a / 2)], 1e-12)
    close(euler_zyx_to_quat(0, a, 0), [np.cos(a / 2), 0, np.sin(a / 2), 0], 1e-12)
    close(euler_zyx_to_quat(0, 0, a), [np.cos(a / 2), np.sin(a / 2), 0, 0], 1e-12)


def test_w_nonnegative():
    q = np.asarray(euler_zyx_to_quat(3.0, 0.0, 3.0), float)
    assert q[0] >= 0, "return the w >= 0 representative"
    close(_q2R(q), _R("z", 3.0) @ _R("x", 3.0), 1e-12)


def test_random_against_matrix():
    rng = np.random.default_rng(181)
    for z, y, x in rng.uniform(-np.pi, np.pi, (200, 3)):
        q = np.asarray(euler_zyx_to_quat(z, y, x), float)
        close(np.linalg.norm(q), 1.0, 1e-12)
        assert q[0] >= -1e-15
        close(_q2R(q), _R("z", z) @ _R("y", y) @ _R("x", x), 1e-12)
