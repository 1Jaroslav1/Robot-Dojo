import numpy as np


def test_zero_error_zero_rate():
    q = np.array([0.3, -1.2, 1.4, -1.8, -1.57, 0.2])
    T, _ = ur5_fk_jac(q)
    close(pose_step(q, T[:3, 3], T[:3, :3], np.zeros(3), np.zeros(3)), np.zeros(6), 1e-9)
