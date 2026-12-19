import numpy as np

A = np.array([[0.0, -1.0], [1.0, 0.0]])   # rotation by 90 degrees
B = np.array([[1.0, 0.0], [0.0, 2.0]])    # stretch y by 2


def test_plan_products():
    close(matmul(A, B), [[0, -2], [1, 0]], 1e-12)
    close(matmul(B, A), [[0, -1], [2, 0]], 1e-12)


def test_rectangular_shapes():
    close(np.asarray(matmul(np.ones((2, 3)), np.ones((3, 4))), float).shape, (2, 4), 0)
