import numpy as np


def test_matrix_shape_and_memory_row():
    A = np.asarray(transition_matrix(1000.0, 1.0, 1.0, 20.0, 1e-3), float)
    assert A.shape == (3, 3)
    close(A[2], [1.0, 0.0, 0.0], 1e-12)
