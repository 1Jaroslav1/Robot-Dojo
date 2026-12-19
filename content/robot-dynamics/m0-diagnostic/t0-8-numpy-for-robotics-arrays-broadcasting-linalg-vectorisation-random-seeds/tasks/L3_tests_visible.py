import numpy as np


def test_identity_batch():
    C = np.stack([np.eye(3), np.eye(3)])
    v = np.array([[1.0, 2, 3], [4, 5, 6]])
    close(apply_batch(C, v), v, 1e-12)
    close(orthogonality_errors(C), [0, 0], 1e-12)
    close(solve_batch(np.stack([2 * np.eye(3), 4 * np.eye(3)]), np.array([[2.0, 4, 6], [4, 4, 4]])), [[1, 2, 3], [1, 1, 1]], 1e-12)
