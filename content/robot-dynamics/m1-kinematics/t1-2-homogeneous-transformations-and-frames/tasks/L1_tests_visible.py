import numpy as np

Rz90 = np.array([[0.0, -1, 0], [1, 0, 0], [0, 0, 1]])


def test_example():
    T = make_T(Rz90, [1.0, 2.0, 3.0])
    close(transform_point(T, [1.0, 0.0, 0.0]), [1.0, 3.0, 3.0], 1e-12)
