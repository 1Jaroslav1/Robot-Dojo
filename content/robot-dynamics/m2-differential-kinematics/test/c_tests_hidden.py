import numpy as np

_UR5T = [(0.089159, 0, np.pi / 2), (0, -0.425, 0), (0, -0.39225, 0), (0.10915, 0, np.pi / 2), (0.09465, 0, -np.pi / 2), (0.0823, 0, 0)]


def _t_fk(q):
    T = np.eye(4)
    for i, (d, a, al) in enumerate(_UR5T):
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(al), np.sin(al)
        T = T @ np.array([[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1.0]])
    return T


def _t_Rot(axis, ang):
    k = np.asarray(axis, float) / np.linalg.norm(axis)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K


def test_pose_error_is_world_frame():
    rng = np.random.default_rng(171)
    for _ in range(10):
        T = _t_fk(rng.uniform(-np.pi, np.pi, 6))
        axis, ang = rng.normal(size=3), rng.uniform(0.05, 2.5)
        Td = np.eye(4)
        Td[:3, :3] = _t_Rot(axis, ang) @ T[:3, :3]
        Td[:3, 3] = T[:3, 3] + rng.normal(scale=0.1, size=3)
        e = np.asarray(pose_error(Td, T), float)
        close(e[:3], Td[:3, 3] - T[:3, 3], 1e-12)
        close(e[3:], ang * axis / np.linalg.norm(axis), 1e-7)


def test_error_shrinks_along_the_newton_step():
    q = np.array([0.4, -1.1, 1.3, -1.0, 1.2, 0.3])
    T, J = ur5_fk_jac(q)
    Td = _t_fk(q + np.array([0.02, -0.03, 0.01, 0.04, -0.02, 0.03]))
    e = np.asarray(pose_error(Td, T), float)
    dq = np.linalg.solve(J, e)
    e2 = np.asarray(pose_error(Td, _t_fk(q + dq)), float)
    assert np.linalg.norm(e2) < 0.05 * np.linalg.norm(e), "a full Newton step should remove almost all of a small error"


def test_converges_on_95_percent():
    rng = np.random.default_rng(172)
    ok = 0
    for _ in range(40):
        qt = rng.uniform(-np.pi, np.pi, 6)
        qt[1] = rng.uniform(-np.pi, 0)
        Td = _t_fk(qt)
        q, it, success = ik_solve(qt + rng.uniform(-0.6, 0.6, 6), Td)
        T = _t_fk(np.asarray(q, float))
        ang = np.arccos(np.clip((np.trace(Td[:3, :3] @ T[:3, :3].T) - 1) / 2, -1, 1))
        ok += bool(np.linalg.norm(T[:3, 3] - Td[:3, 3]) < 1e-6 and ang < 1e-6 and it < 100)
    assert ok >= 38, f"IK converged on {ok}/40 targets (need >= 38)"
