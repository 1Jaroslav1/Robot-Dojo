import numpy as np

s = np.sqrt(0.5)


def test_quat_90_about_z():
    close(quat_to_rotmat([s, 0, 0, s]) @ np.array([1.0, 0, 0]), [0, 1, 0], 1e-12)


def test_rotmat_to_quat_90_about_z():
    Rz = np.array([[0.0, -1, 0], [1, 0, 0], [0, 0, 1]])
    close(rotmat_to_quat(Rz), [s, 0, 0, s], 1e-12)
