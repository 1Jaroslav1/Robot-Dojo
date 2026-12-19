import numpy as np


def test_quarter_turn_about_z():
    close(rodrigues([0.0, 0.0, np.pi / 2], 1.0), [[0, -1, 0], [1, 0, 0], [0, 0, 1]], 1e-12)
