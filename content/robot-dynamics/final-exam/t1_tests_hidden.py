import numpy as np

_rng = np.random.default_rng(7)
_QS = [np.zeros(3), np.array([np.pi / 2, 0.0, 0.2]), np.array([0.0, -np.pi / 2, 0.0])] + \
      [np.array([_rng.uniform(-3, 3), _rng.uniform(-1.5, 1.5), _rng.uniform(0, 0.4)]) for _ in range(5)]


def _ref_fk(q):
    q1, q2, q3 = q
    c1, s1, c2, s2 = np.cos(q1), np.sin(q1), np.cos(q2), np.sin(q2)
    Rz = np.array([[c1, -s1, 0], [s1, c1, 0], [0, 0, 1.0]])
    Ry = np.array([[c2, 0, s2], [0, 1.0, 0], [-s2, 0, c2]])
    C = Rz @ Ry
    return C, np.array([0, 0, 0.5]) + C @ np.array([0.3 + q3, 0, -0.1])


def _vee(S):
    return np.array([S[2, 1] - S[1, 2], S[0, 2] - S[2, 0], S[1, 0] - S[0, 1]]) / 2


def test_fk_known_poses():
    for q in _QS:
        T = np.asarray(fk(q), float)
        C, p = _ref_fk(q)
        close(T[:3, :3], C, 1e-9)
        close(T[:3, 3], p, 1e-9)
        close(T[3], [0, 0, 0, 1], 1e-12)


def test_fk_special_values():
    # arm swung to +y and extended by 0.2 m
    close(np.asarray(fk([np.pi / 2, 0.0, 0.2]), float)[:3, 3], [0.0, 0.5, 0.4], 1e-9)
    # shoulder pitched by -90 deg: the arm points straight up, the tool offset points along +x
    close(np.asarray(fk([0.0, -np.pi / 2, 0.0]), float)[:3, 3], [0.1, 0.0, 0.8], 1e-9)


def test_rotation_is_proper():
    for q in _QS:
        C = np.asarray(fk(q), float)[:3, :3]
        close(C.T @ C, np.eye(3), 1e-9)
        close(np.linalg.det(C), 1.0, 1e-9)


def test_jacobian_matches_finite_differences():
    eps = 1e-6
    for q in _QS:
        J = np.asarray(jacobian(q), float)
        assert J.shape == (6, 3), f"J must be 6x3, got {J.shape}"
        T0 = np.asarray(fk(q), float)
        for i in range(3):
            dq = np.zeros(3); dq[i] = eps
            Tp = np.asarray(fk(q + dq), float); Tm = np.asarray(fk(q - dq), float)
            v = (Tp[:3, 3] - Tm[:3, 3]) / (2 * eps)
            w = _vee((Tp[:3, :3] - Tm[:3, :3]) / (2 * eps) @ T0[:3, :3].T)
            close(J[:3, i], v, 1e-5)
            close(J[3:, i], w, 1e-5)


def test_linear_part_is_stacked_first():
    J = np.asarray(jacobian(np.zeros(3)), float)
    # joint 1 rotates about world z: angular part (0, 0, 1) must sit in rows 3..5
    close(J[3:, 0], [0, 0, 1], 1e-9)
    # prismatic joint: no angular velocity, linear velocity along the arm (+x at home)
    close(J[:, 2], [1, 0, 0, 0, 0, 0], 1e-9)


def test_joint1_column_with_arm_vertical():
    # arm pointing up: only the tool offset gives joint 1 a lever arm
    J = np.asarray(jacobian([0.3, -np.pi / 2, 0.0]), float)
    C, p = _ref_fk([0.3, -np.pi / 2, 0.0])
    expected_v1 = np.cross([0, 0, 1.0], p - np.array([0, 0, 0.5]))
    close(J[:3, 0], expected_v1, 1e-9)
