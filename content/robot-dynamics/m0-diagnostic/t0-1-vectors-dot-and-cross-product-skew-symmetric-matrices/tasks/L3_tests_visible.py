import numpy as np


def test_skew_sq_identity():
    a = np.array([1.0, 2.0, 3.0])
    close(skew_sq(a), skew(a) @ skew(a), 1e-12)


def test_cube_rule():
    a = np.array([0.5, -1.0, 2.0])
    close(skew_power(a, 3), -(a @ a) * skew(a), 1e-12)


def test_exp_quarter_turn_about_z():
    close(expm_skew([0, 0, np.pi / 2]), [[0, -1, 0], [1, 0, 0], [0, 0, 1]], 1e-12)
