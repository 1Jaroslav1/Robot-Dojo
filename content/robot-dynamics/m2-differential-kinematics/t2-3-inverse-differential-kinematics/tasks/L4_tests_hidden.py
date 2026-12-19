import numpy as np


def test_within_limits_and_maximal():
    rng = np.random.default_rng(101)
    for _ in range(50):
        n = rng.integers(2, 8)
        qd = rng.normal(scale=3.0, size=n)
        lim = rng.uniform(0.5, 2.0, n)
        s = np.asarray(scale_joint_rates(qd, lim))
        c = np.asarray(clamp_joint_rates(qd, lim))
        assert np.all(np.abs(s) <= lim + 1e-12) and np.all(np.abs(c) <= lim + 1e-12)
        if np.any(np.abs(qd) > lim):
            assert abs(np.max(np.abs(s) / lim) - 1.0) < 1e-12, "rescaling must use the largest allowed factor"
            k = np.argmax(np.abs(qd) / lim)
            assert abs(s[k] / qd[k] - np.max(np.abs(qd) / lim) ** -1) < 1e-12
        else:
            close(s, qd, 1e-15)


def test_scaling_preserves_task_direction():
    rng = np.random.default_rng(102)
    for _ in range(50):
        J = rng.normal(size=(3, 6))
        qd = rng.normal(scale=3.0, size=6)
        lim = rng.uniform(0.5, 2.0, 6)
        s = np.asarray(scale_joint_rates(qd, lim))
        assert task_direction_error(J, qd, s) < 1e-7
        a, b = J @ qd, J @ s
        assert abs(np.linalg.norm(np.cross(a, b))) < 1e-9 * max(1.0, np.linalg.norm(a) ** 2) and a @ b > 0


def test_clamping_can_break_direction():
    J = np.array([[1.0, 1.0], [0.0, 1.0]])
    qd = np.array([3.0, 0.5])
    lim = np.array([1.0, 1.0])
    ang = task_direction_error(J, qd, clamp_joint_rates(qd, lim))
    a, b = J @ qd, J @ np.array([1.0, 0.5])
    ref = np.arccos(a @ b / np.linalg.norm(a) / np.linalg.norm(b))
    assert abs(ang - ref) < 1e-9 and ang > 0.05


def test_direction_error_zero_vector():
    assert task_direction_error(np.eye(2), [0.0, 0.0], [1.0, 0.0]) == 0.0
