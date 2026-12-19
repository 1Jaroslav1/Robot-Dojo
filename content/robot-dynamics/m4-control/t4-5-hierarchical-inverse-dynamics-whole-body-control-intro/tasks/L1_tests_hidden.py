import numpy as np


def test_lesson_example():
    A, b = task_to_ls([[1.0, 1.0, 0.0]], [0.5], [2.5])
    close(A, [[1.0, 1.0, 0.0]], 1e-12)
    close(b, [2.0], 1e-12)
    close(solve_ls(A, b), [1.0, 1.0, 0.0], 1e-9)


def test_redundant_task_min_norm():
    rng = np.random.default_rng(45)
    J = rng.normal(size=(2, 4)); d = rng.normal(size=2); x = rng.normal(size=2)
    A, b = task_to_ls(J, d, x)
    qdd = np.asarray(solve_ls(A, b), float)
    close(J @ qdd + d, x, 1e-9)                       # task met exactly
    close(qdd, np.linalg.pinv(J) @ (x - d), 1e-9)     # and with the smallest norm


def test_overdetermined_and_rank_deficient():
    rng = np.random.default_rng(46)
    A = rng.normal(size=(5, 3)); b = rng.normal(size=5)
    close(solve_ls(A, b), np.linalg.lstsq(A, b, rcond=None)[0], 1e-9)
    A2 = np.array([[1.0, 2.0, 0.0], [2.0, 4.0, 0.0]]); b2 = np.array([1.0, 3.0])
    close(solve_ls(A2, b2), np.linalg.pinv(A2) @ b2, 1e-9)
