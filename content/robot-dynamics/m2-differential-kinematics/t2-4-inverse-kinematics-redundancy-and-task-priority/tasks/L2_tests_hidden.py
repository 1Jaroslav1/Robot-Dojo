import numpy as np

_UR5T = [(0.089159, 0, np.pi / 2), (0, -0.425, 0), (0, -0.39225, 0), (0.10915, 0, np.pi / 2), (0.09465, 0, -np.pi / 2), (0.0823, 0, 0)]


def _t_fkj(q):
    T = np.eye(4)
    z, p = [], []
    for i, (d, a, al) in enumerate(_UR5T):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(al), np.sin(al)
        T = T @ np.array([[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1.0]])
    J = np.zeros((6, 6))
    for i in range(6):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def _t_angle(R):
    return np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))


def _t_Rot(axis, ang):
    k = np.asarray(axis, float) / np.linalg.norm(axis)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K


_HOME = np.array([0.0, -1.2, 1.5, -1.9, -1.57, 0.0])


def test_orientation_error_values():
    rng = np.random.default_rng(121)
    for _ in range(10):
        axis = rng.normal(size=3)
        ang = rng.uniform(0.01, 3.0)
        R = _t_Rot(rng.normal(size=3), rng.uniform(0, 3))
        e = np.asarray(orientation_error(_t_Rot(axis, ang) @ R, R))
        close(e, ang * axis / np.linalg.norm(axis), 1e-7)
    close(orientation_error(np.eye(3), np.eye(3)), np.zeros(3), 1e-12)


def test_position_ik_95_percent_under_100_iterations():
    rng = np.random.default_rng(122)
    ok = 0
    its = []
    for _ in range(40):
        qt = rng.uniform(-np.pi, np.pi, 6)
        qt[1] = rng.uniform(-np.pi, 0)
        p = _t_fkj(qt)[0][:3, 3]
        q, it, success = ik_position(_t_fkj, _HOME.copy(), p)
        good = np.linalg.norm(_t_fkj(np.asarray(q, float))[0][:3, 3] - p) < 1e-6 and it < 100
        ok += bool(good)
        its.append(it)
        assert bool(success) == bool(np.linalg.norm(_t_fkj(np.asarray(q, float))[0][:3, 3] - p) < 1e-6), "success flag must match the result"
    assert ok >= 38, f"position IK converged on {ok}/40 targets (need >= 38, i.e. 95%)"


def test_pose_ik_95_percent_under_100_iterations():
    rng = np.random.default_rng(123)
    ok = 0
    for _ in range(40):
        qt = rng.uniform(-np.pi, np.pi, 6)
        qt[1] = rng.uniform(-np.pi, 0)
        Td = _t_fkj(qt)[0]
        q, it, success = ik_pose(_t_fkj, qt + rng.uniform(-0.6, 0.6, 6), Td)
        T = _t_fkj(np.asarray(q, float))[0]
        good = np.linalg.norm(T[:3, 3] - Td[:3, 3]) < 1e-6 and _t_angle(Td[:3, :3] @ T[:3, :3].T) < 1e-6 and it < 100
        ok += bool(good)
    assert ok >= 38, f"pose IK converged on {ok}/40 targets (need >= 38, i.e. 95%)"


def test_reports_failure_for_unreachable_target():
    q, it, success = ik_position(_t_fkj, _HOME.copy(), np.array([3.0, 0.0, 0.0]), max_iter=30)
    assert not success and it == 30
