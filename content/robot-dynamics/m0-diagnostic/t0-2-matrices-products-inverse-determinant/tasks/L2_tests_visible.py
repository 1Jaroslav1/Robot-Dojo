import numpy as np


def test_quick_check_matrix():
    close(det3([[2, 1, 0], [0, 3, 0], [1, 0, 1]]), 6.0, 1e-12)


def test_inverse_of_diagonal():
    close(inv3(np.diag([2.0, 4.0, 5.0])), np.diag([0.5, 0.25, 0.2]), 1e-15)
