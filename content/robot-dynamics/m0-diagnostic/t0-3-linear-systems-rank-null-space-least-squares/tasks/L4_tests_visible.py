import numpy as np


def test_min_norm_single_equation():
    # x1 + x2 = 2: the shortest solution is (1, 1)
    close(min_norm_solution([[1.0, 1.0]], [2.0]), [1.0, 1.0], 1e-12)


def test_closest_to_preference():
    # x1 + x2 = 2 closest to (3, 0) is (2.5, -0.5)
    close(closest_solution([[1.0, 1.0]], [2.0], [3.0, 0.0]), [2.5, -0.5], 1e-12)
