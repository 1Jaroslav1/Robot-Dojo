import numpy as np


def test_unit_cube():
    close(box_inertia(6.0, 1.0, 1.0, 1.0), np.eye(3), 1e-12)
