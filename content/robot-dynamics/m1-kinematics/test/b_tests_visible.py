import numpy as np

T_AB = np.array([[0.0, 0, 1, 1], [0, 1, 0, 2], [-1, 0, 0, 3], [0, 0, 0, 1]])


def test_given_point():
    close(point_in_B(T_AB, [2.0, 2.0, 2.0]), [1.0, 0.0, 1.0], 1e-12)
