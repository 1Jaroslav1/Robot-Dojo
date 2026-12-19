import numpy as np


def test_plan_example():
    a, b = np.array([1.0, 2, 2]), np.array([2.0, 0, 1])
    close(cross(a, b), [2, 3, -4], 1e-12)
    close(angle(a, b), np.arccos(4 / (3 * np.sqrt(5))), 1e-12)


def test_right_hand_rule():
    close(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1], 1e-12)
