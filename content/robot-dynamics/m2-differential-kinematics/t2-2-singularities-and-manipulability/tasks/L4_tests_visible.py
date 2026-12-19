import numpy as np


def test_path_points_endpoints():
    P = np.asarray(path_points((0.5, 0.8), 0.6, 41))
    assert P.shape == (41, 2)
    close(P[0], [0.2, 0.8], 1e-12)
    close(P[-1], [0.8, 0.8], 1e-12)
