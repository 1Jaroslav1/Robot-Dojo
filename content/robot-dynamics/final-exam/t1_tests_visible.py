import numpy as np


def test_fk_home_pose():
    T = np.asarray(fk(np.zeros(3)), float)
    close(T.shape, (4, 4), 0)
    close(T[:3, 3], [0.3, 0.0, 0.4], 1e-9)


def test_jacobian_shape():
    J = np.asarray(jacobian(np.array([0.2, -0.3, 0.1])), float)
    close(J.shape, (6, 3), 0)
