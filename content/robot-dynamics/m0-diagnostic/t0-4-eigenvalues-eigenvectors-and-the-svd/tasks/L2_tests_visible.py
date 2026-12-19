import numpy as np


def test_plan_matrix():
    lam, v, it = power_iteration(np.array([[2.0, 1.0], [1.0, 2.0]]))
    close(lam, 3.0, 1e-9)
    close(abs(v @ np.array([1.0, 1.0])) / np.sqrt(2), 1.0, 1e-9)
