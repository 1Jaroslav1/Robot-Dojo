import numpy as np


def _rot(u, a):
    u = np.asarray(u, float)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _ref(q):
    # same chain, accumulated as (R, p) pairs instead of 4x4 products
    R, p = _rot([0, 0, 1], q[0]), np.zeros(3)
    p = p + R @ [0, 0, 0.4]
    R = R @ _rot([0, 1, 0], q[1])
    p = p + R @ [0.5, 0.1, 0]
    R = R @ _rot([0, 1, 0], q[2])
    p = p + R @ [0.3, 0, 0]
    return R, p


def _check(q):
    T = np.asarray(fk_spatial_3r(q), float)
    close(T.shape, (4, 4), 0)
    R, p = _ref(q)
    close(T[:3, :3], R, 1e-12)
    close(T[:3, 3], p, 1e-12)
    close(T[3], [0, 0, 0, 1], 0)


def test_home_pose():
    T = np.asarray(fk_spatial_3r([0.0, 0.0, 0.0]), float)
    close(T[:3, 3], [0.8, 0.1, 0.4], 1e-12)
    close(T[:3, :3], np.eye(3), 1e-12)


def test_base_yaw_90():
    close(np.asarray(fk_spatial_3r([np.pi / 2, 0.0, 0.0]), float)[:3, 3], [-0.1, 0.8, 0.4], 1e-12)


def test_pointing_up():
    close(np.asarray(fk_spatial_3r([0.0, -np.pi / 2, 0.0]), float)[:3, 3], [0.0, 0.1, 1.2], 1e-12)


def test_elbow_only():
    close(np.asarray(fk_spatial_3r([0.0, 0.0, -np.pi / 2]), float)[:3, 3], [0.5, 0.1, 0.7], 1e-12)


def test_random_configurations():
    rng = np.random.default_rng(201)
    for q in rng.uniform(-np.pi, np.pi, (25, 3)):
        _check(q)
