import numpy as np

UR5 = [(0, np.pi / 2, 0.089159, 0), (-0.425, 0, 0, 0), (-0.39225, 0, 0, 0),
       (0, np.pi / 2, 0.10915, 0), (0, -np.pi / 2, 0.09465, 0), (0, 0, 0.0823, 0)]


def test_ur5_zero_position():
    close(np.asarray(fk_dh(UR5, np.zeros(6)), float)[:3, 3], [-0.81725, -0.19145, -0.005491], 1e-9)
