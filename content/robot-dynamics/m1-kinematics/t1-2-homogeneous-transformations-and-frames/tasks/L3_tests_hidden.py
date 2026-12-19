import numpy as np

_T_wb = np.eye(4)
_T_wb[:3, 3] = [0.0, 0.0, 0.5]
_T_bt = np.array([[0.0, -1, 0, 0.4], [1, 0, 0, 0], [0, 0, 1, 0.3], [0, 0, 0, 1]])
_T_tc = np.array([[1.0, 0, 0, 0], [0, -1, 0, 0], [0, 0, -1, 0.1], [0, 0, 0, 1]])


def _rand_T(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q @ np.diag(np.sign(np.diag(R)))
    if np.linalg.det(Q) < 0:
        Q[:, 0] *= -1
    T = np.eye(4)
    T[:3, :3] = Q
    T[:3, 3] = rng.normal(size=3)
    return T


def test_example_point():
    close(point_in_camera(_T_wb, _T_bt, _T_tc, [0.4, 0.5, 0.2]), [0.5, 0.0, 0.7], 1e-12)


def test_example_transform():
    expected = np.array([[0.0, 1, 0, 0], [1, 0, 0, -0.4], [0, 0, -1, 0.9], [0, 0, 0, 1]])
    close(cam_from_world(_T_wb, _T_bt, _T_tc), expected, 1e-12)


def test_inverse_of_chain():
    rng = np.random.default_rng(71)
    for _ in range(10):
        A, B, Cc = _rand_T(rng), _rand_T(rng), _rand_T(rng)
        Tcw = np.asarray(cam_from_world(A, B, Cc), float)
        close(Tcw @ (A @ B @ Cc), np.eye(4), 1e-11)
        close(Tcw[3], [0, 0, 0, 1], 1e-15)


def test_random_points():
    rng = np.random.default_rng(72)
    for _ in range(10):
        A, B, Cc = _rand_T(rng), _rand_T(rng), _rand_T(rng)
        p = rng.normal(size=3)
        Twc = A @ B @ Cc
        expected = Twc[:3, :3].T @ (p - Twc[:3, 3])
        close(point_in_camera(A, B, Cc, p), expected, 1e-11)


def test_point_on_optical_axis():
    rng = np.random.default_rng(73)
    A, B, Cc = _rand_T(rng), _rand_T(rng), _rand_T(rng)
    Twc = A @ B @ Cc
    p = Twc[:3, 3] + 2.5 * Twc[:3, 2]
    close(point_in_camera(A, B, Cc, p), [0.0, 0.0, 2.5], 1e-11)
