import numpy as np


def _t_q2R(q):
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def _t_rv(R):
    th = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    return 0.5 * v if th < 1e-9 else th / (2 * np.sin(th)) * v


def _t_rand_q(rng):
    q = rng.normal(size=4)
    return q / np.linalg.norm(q)


def test_hamilton_product():
    i, j, k = [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]
    close(quat_multiply(i, j), k, 1e-12)
    close(quat_multiply(j, i), [0, 0, 0, -1], 1e-12)
    rng = np.random.default_rng(151)
    for _ in range(10):
        a, b = _t_rand_q(rng), _t_rand_q(rng)
        close(_t_q2R(quat_multiply(a, b)), _t_q2R(a) @ _t_q2R(b), 1e-9)


def test_conjugate():
    close(quat_conjugate([0.5, 0.5, -0.5, 0.5]), [0.5, -0.5, 0.5, -0.5], 1e-12)


def test_plan_example_and_double_cover():
    qd = np.array([np.cos(np.pi / 4), 0, 0, np.sin(np.pi / 4)])
    close(quat_error(qd, [1, 0, 0, 0]), [0, 0, np.pi / 2], 1e-9)
    close(quat_error(-qd, [1, 0, 0, 0]), [0, 0, np.pi / 2], 1e-9)
    close(quat_error(qd, [-1, 0, 0, 0]), [0, 0, np.pi / 2], 1e-9)


def test_matches_rotation_matrix_log():
    rng = np.random.default_rng(152)
    n = 0
    while n < 20:
        qd, q = _t_rand_q(rng), _t_rand_q(rng)
        R = _t_q2R(qd) @ _t_q2R(q).T
        if np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)) > 3.0:
            continue
        close(quat_error(qd, q), _t_rv(R), 1e-8)
        n += 1


def test_small_and_zero_error():
    q = _t_rand_q(np.random.default_rng(153))
    close(quat_error(q, q), np.zeros(3), 1e-12)
    dq = np.array([np.cos(5e-9), np.sin(5e-9), 0, 0])
    close(quat_error(quat_multiply(dq, q), q), [1e-8, 0, 0], 1e-14)
