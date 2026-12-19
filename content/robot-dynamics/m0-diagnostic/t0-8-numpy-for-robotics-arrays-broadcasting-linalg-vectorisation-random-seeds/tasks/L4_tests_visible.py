import numpy as np


def test_zero_configuration():
    L = np.array([1.0, 0.5, 0.25])
    close(fk_3r_batch(np.zeros((1, 3)), L), [[1.75, 0, 0]], 1e-12)
    close(jacobian_3r_batch(np.zeros((1, 3)), L), [[[0, 0, 0], [1.75, 0.75, 0.25], [1, 1, 1]]], 1e-12)
