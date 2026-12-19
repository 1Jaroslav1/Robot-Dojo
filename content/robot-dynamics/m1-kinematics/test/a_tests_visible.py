import numpy as np


def test_pure_yaw_90():
    close(euler_zyx_to_quat(np.pi / 2, 0.0, 0.0), [np.sqrt(0.5), 0, 0, np.sqrt(0.5)], 1e-12)
