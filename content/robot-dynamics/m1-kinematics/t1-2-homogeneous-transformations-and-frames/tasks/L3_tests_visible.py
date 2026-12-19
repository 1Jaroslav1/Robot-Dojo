import numpy as np

T_wb = np.eye(4)
T_wb[:3, 3] = [0.0, 0.0, 0.5]
T_bt = np.array([[0.0, -1, 0, 0.4], [1, 0, 0, 0], [0, 0, 1, 0.3], [0, 0, 0, 1]])
T_tc = np.array([[1.0, 0, 0, 0], [0, -1, 0, 0], [0, 0, -1, 0.1], [0, 0, 0, 1]])


def test_example():
    close(point_in_camera(T_wb, T_bt, T_tc, [0.4, 0.5, 0.2]), [0.5, 0.0, 0.7], 1e-12)
