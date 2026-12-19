import numpy as np


def test_grid_shape():
    q1s, q2s, W = manipulability_grid(1.0, 1.0, 9)
    assert np.asarray(W).shape == (9, 9)
