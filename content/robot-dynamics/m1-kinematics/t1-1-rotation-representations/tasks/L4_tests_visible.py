import numpy as np


def test_half_turn_about_x():
    q = np.asarray(rotmat_to_quat_robust(np.diag([1.0, -1.0, -1.0])), float)
    close(abs(q), [0, 1, 0, 0], 1e-12)
