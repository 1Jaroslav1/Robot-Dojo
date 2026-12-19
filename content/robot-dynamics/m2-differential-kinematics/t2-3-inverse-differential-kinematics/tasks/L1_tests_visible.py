import numpy as np


def test_given_value():
    close(inverse_jacobian_2r((0.0, np.pi / 2)), [[0, 1], [-1, -1]], 1e-9)
