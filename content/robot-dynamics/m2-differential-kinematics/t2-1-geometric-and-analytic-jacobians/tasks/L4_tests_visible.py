import numpy as np


def test_2r_example():
    close(jacobian_dot_planar([0.0, np.pi / 2], [1.0, 0.0], [1.0, 1.0]), [[-1, 0], [-1, -1]], 1e-9)
