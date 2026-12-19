import numpy as np


def _t_min_residual(J1, x1, J2, x2):
    J1p = np.linalg.pinv(J1)
    N1 = np.eye(J1.shape[1]) - J1p @ J1
    r = x2 - J2 @ J1p @ x1
    A = J2 @ N1
    return np.linalg.norm(r - A @ np.linalg.pinv(A, rcond=1e-6) @ r)


def test_strict_priority_random_conflicting_tasks():
    rng = np.random.default_rng(141)
    for _ in range(20):
        J1, x1 = rng.normal(size=(6, 7)), rng.normal(size=6)
        J2, x2 = rng.normal(size=(3, 7)), rng.normal(size=3)
        J3, x3 = np.eye(7), rng.normal(size=7)
        qd12 = np.asarray(task_priority_step([(J1, x1), (J2, x2)]))
        qd123 = np.asarray(task_priority_step([(J1, x1), (J2, x2), (J3, x3)]))
        close(J1 @ qd12, x1, 1e-8)
        close(J1 @ qd123, x1, 1e-8)
        rmin = _t_min_residual(J1, x1, J2, x2)
        r12 = np.linalg.norm(J2 @ qd12 - x2)
        r123 = np.linalg.norm(J2 @ qd123 - x2)
        assert abs(r12 - rmin) < 1e-7, f"task-2 residual {r12:.6f}, best possible {rmin:.6f}"
        assert abs(r123 - r12) < 1e-7, "task 3 must not change the task-2 residual"
        close(J2 @ qd123, J2 @ qd12, 1e-7)


def test_compatible_tasks_all_met():
    rng = np.random.default_rng(142)
    for _ in range(10):
        J1, J2, J3 = rng.normal(size=(2, 7)), rng.normal(size=(2, 7)), rng.normal(size=(3, 7))
        x1, x2, x3 = rng.normal(size=2), rng.normal(size=2), rng.normal(size=3)
        qd = np.asarray(task_priority_step([(J1, x1), (J2, x2), (J3, x3)]))
        close(J1 @ qd, x1, 1e-8)
        close(J2 @ qd, x2, 1e-8)
        close(J3 @ qd, x3, 1e-8)


def test_redundant_higher_task_rows_are_dropped():
    # task 2 repeats a row of task 1 with a conflicting target: rcond must drop it, not blow up
    J1 = np.array([[1.0, 0.0, 0.0, 0.0], [0.0, 1.0, 0.0, 0.0]])
    J2 = np.array([[1.0, 0.0, 0.0, 0.0], [0.0, 0.0, 1.0, 0.0]])
    qd = np.asarray(task_priority_step([(J1, [1.0, 2.0]), (J2, [5.0, 3.0])]))
    close(qd, [1.0, 2.0, 3.0, 0.0], 1e-9)


def test_seven_dof_pose_elbow_posture():
    D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
    AL = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
    q = np.array([0.2, 0.7, -0.3, -1.2, 0.4, 0.9, 0.1])
    T = np.eye(4)
    F = [T]
    for i in range(7):
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(AL[i]), np.sin(AL[i])
        T = T @ np.array([[ct, -st * ca, st * sa, 0], [st, ct * ca, -ct * sa, 0], [0, sa, ca, D[i]], [0, 0, 0, 1.0]])
        F.append(T)
    Je, Jel = np.zeros((6, 7)), np.zeros((3, 7))
    for i in range(7):
        z = F[i][:3, 2]
        Je[:3, i] = np.cross(z, F[-1][:3, 3] - F[i][:3, 3])
        Je[3:, i] = z
        if i < 3:
            Jel[:, i] = np.cross(z, F[3][:3, 3] - F[i][:3, 3])  # elbow = origin of frame 3
    xe = np.array([0.05, -0.02, 0.01, 0.0, 0.1, 0.0])
    xel = np.array([0.0, 0.1, 0.0])
    xp = -0.5 * q
    qd2 = np.asarray(task_priority_step([(Je, xe), (Jel, xel)]))
    qd3 = np.asarray(task_priority_step([(Je, xe), (Jel, xel), (np.eye(7), xp)]))
    close(Je @ qd3, xe, 1e-8)
    assert abs(_t_min_residual(Je, xe, Jel, xel) - np.linalg.norm(Jel @ qd2 - xel)) < 1e-7
    assert abs(np.linalg.norm(Jel @ qd3 - xel) - np.linalg.norm(Jel @ qd2 - xel)) < 1e-7
