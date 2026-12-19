import numpy as np


def test_orientation_error_about_z():
    c, s = np.cos(0.3), np.sin(0.3)
    Rz = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
    close(orientation_error(Rz, np.eye(3)), [0, 0, 0.3], 1e-9)


def test_position_ik_one_target():
    q_true = np.array([0.3, -1.0, 1.2, -0.8, 1.1, 0.2])
    p = ur5_fk_jac(q_true)[0][:3, 3]
    q, it, ok = ik_position(ur5_fk_jac, np.array([0, -1.2, 1.5, -1.9, -1.57, 0.0]), p)
    assert ok and np.linalg.norm(ur5_fk_jac(q)[0][:3, 3] - p) < 1e-6
