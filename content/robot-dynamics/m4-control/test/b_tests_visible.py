import numpy as np


def test_gravity_horizontal():
    close(gravity(np.zeros(2)), [(1.5 + 1.0) * 9.81 * 0.5 + 9.81 * 0.5, 9.81 * 0.5], 1e-6)
