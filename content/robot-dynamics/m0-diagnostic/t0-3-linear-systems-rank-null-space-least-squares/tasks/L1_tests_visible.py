import numpy as np


def test_plan_matrix():
    A = np.array([[1.0, 2, 3], [2, 4, 6], [1, 0, 1]])
    assert rank(A) == 2
    close(null_space_basis(A), [[-1], [-1], [1]], 1e-12)


def test_diagnostic_matrix():
    assert rank([[1, 2, 3], [2, 4, 6]]) == 1
