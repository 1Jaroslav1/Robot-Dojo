import numpy as np


def test_given_system():
    A = np.array([[3.0, 1.0], [1.0, 2.0]])
    b = np.array([9.0, 8.0])
    close(solve_system(A, b), [2.0, 3.0], 1e-9)


def test_random_system_residual():
    rng = np.random.default_rng(1)
    A = rng.normal(size=(5, 5)) + 5.0 * np.eye(5)
    b = rng.normal(size=5)
    x = np.asarray(solve_system(A, b))
    close(A @ x, b, 1e-9)
