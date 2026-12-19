import numpy as np

_s = np.sqrt(0.5)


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


def test_quat_to_rotmat_reference():
    close(quat_to_rotmat([_s, 0, 0, _s]), _R("z", np.pi / 2), 1e-12)
    close(quat_to_rotmat([1.0, 0, 0, 0]), np.eye(3), 1e-12)
    a = 0.7
    close(quat_to_rotmat([np.cos(a / 2), 0, np.sin(a / 2), 0]), _R("y", a), 1e-12)


def test_rotmat_to_quat_reference():
    close(rotmat_to_quat(_R("z", np.pi / 2)), [_s, 0, 0, _s], 1e-12)
    a = -1.1
    close(rotmat_to_quat(_R("x", a)), [np.cos(a / 2), np.sin(a / 2), 0, 0], 1e-12)


def test_w_nonnegative_representative():
    # 270 deg about x: the half-angle cosine is negative, the answer must flip sign
    q = np.asarray(rotmat_to_quat(_R("x", 1.5 * np.pi)), float)
    close(q, [_s, -_s, 0, 0], 1e-12)


def test_euler_zyx_order():
    chi = (0.3, -0.2, 0.5)
    close(euler_zyx_to_rotmat(chi), _R("z", 0.3) @ _R("y", -0.2) @ _R("x", 0.5), 1e-12)
    close(euler_zyx_to_rotmat((np.pi / 2, 0, 0)), _R("z", np.pi / 2), 1e-12)


def test_euler_matrix_is_rotation():
    rng = np.random.default_rng(21)
    for chi in rng.uniform(-np.pi, np.pi, (50, 3)):
        C = np.asarray(euler_zyx_to_rotmat(chi), float)
        close(C.T @ C, np.eye(3), 1e-12)
        close(np.linalg.det(C), 1.0, 1e-12)


def test_round_trip_quat_rotmat_quat_1000():
    rng = np.random.default_rng(22)
    Q = rng.normal(size=(1000, 4))
    Q /= np.linalg.norm(Q, axis=1, keepdims=True)
    Q[Q[:, 0] < 0] *= -1
    worst = 0.0
    for q in Q:
        C = np.asarray(quat_to_rotmat(q), float)
        close(C, _q2R(q), 1e-9)
        q2 = np.asarray(rotmat_to_quat(C), float)
        assert q2[0] >= 0, "w must be >= 0"
        worst = max(worst, float(np.max(np.abs(q2 - q))))
    assert worst < 1e-9, f"round-trip error {worst:.3g}"


def test_round_trip_euler_rotmat_quat_rotmat_1000():
    rng = np.random.default_rng(23)
    worst = 0.0
    for chi in rng.uniform([-np.pi, -1.5, -np.pi], [np.pi, 1.5, np.pi], (1000, 3)):
        C = np.asarray(euler_zyx_to_rotmat(chi), float)
        q = np.asarray(rotmat_to_quat(C), float)
        assert abs(np.linalg.norm(q) - 1) < 1e-12, "quaternion must be unit"
        worst = max(worst, float(np.max(np.abs(np.asarray(quat_to_rotmat(q), float) - C))))
    assert worst < 1e-9, f"round-trip error {worst:.3g}"
