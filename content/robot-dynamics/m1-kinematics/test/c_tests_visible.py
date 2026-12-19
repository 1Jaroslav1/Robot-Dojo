import numpy as np


def test_home_pose():
    T = np.asarray(fk_spatial_3r([0.0, 0.0, 0.0]), float)
    close(T[:3, 3], [0.8, 0.1, 0.4], 1e-12)
    close(T[:3, :3], np.eye(3), 1e-12)
