import numpy as np


def _q2R(q):
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def _axis_angle(u, a):
    u = np.asarray(u, float) / np.linalg.norm(u)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _check(C, tol=1e-10):
    q = np.asarray(rotmat_to_quat_robust(C), float)
    assert q.shape == (4,), f"shape {q.shape}"
    assert np.all(np.isfinite(q)), f"non-finite quaternion {q.tolist()}"
    close(np.linalg.norm(q), 1.0, 1e-12)
    assert q[0] >= -1e-15, "w must be >= 0"
    close(_q2R(q), C, tol)
    return q


def test_exact_half_turns_about_axes():
    for d in ([1, -1, -1], [-1, 1, -1], [-1, -1, 1]):
        _check(np.diag(np.array(d, float)))


def test_exact_half_turns_about_skewed_axes():
    for u in ([1, 1, 0], [0, 1, -1], [1, 2, 3], [-2, 0.5, 1]):
        q = _check(_axis_angle(u, np.pi))
        close(abs(q[0]), 0.0, 1e-12)


def test_near_half_turns():
    rng = np.random.default_rng(41)
    for u in rng.normal(size=(20, 3)):
        for eps in (1e-6, 1e-8, 1e-10):
            _check(_axis_angle(u, np.pi - eps))


def test_known_quaternion_near_half_turn():
    a = np.pi - 1e-9
    u = np.array([0.0, 0.6, 0.8])
    q = _check(_axis_angle(u, a))
    close(q, np.concatenate([[np.cos(a / 2)], np.sin(a / 2) * u]), 1e-9)


def test_random_rotations():
    rng = np.random.default_rng(42)
    Q = rng.normal(size=(500, 4))
    Q /= np.linalg.norm(Q, axis=1, keepdims=True)
    for q in Q:
        out = _check(_q2R(q))
        close(out, q if q[0] >= 0 else -q, 1e-10)


def test_identity():
    close(rotmat_to_quat_robust(np.eye(3)), [1, 0, 0, 0], 1e-15)
