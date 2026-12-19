import numpy as np


def test_three_points():
    P = np.array([[0.0, 0, 0], [3, 4, 0], [0, 0, 1]])
    close(pairwise_distances(P), [[0, 5, 1], [5, 0, np.sqrt(26)], [1, np.sqrt(26), 0]], 1e-12)
