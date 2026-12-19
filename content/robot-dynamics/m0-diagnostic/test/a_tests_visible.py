import numpy as np


def test_rank_one_matrix():
    N = np.asarray(null_space(np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0]])), float)
    assert N.shape == (3, 2)
    close(np.array([[1.0, 2.0, 3.0]]) @ N, np.zeros((1, 2)), 1e-12)
