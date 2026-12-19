import numpy as np

_UR5 = [[0, 0.089159, 0, np.pi / 2], [0, 0, -0.425, 0], [0, 0, -0.39225, 0],
        [0, 0.10915, 0, np.pi / 2], [0, 0.09465, 0, -np.pi / 2], [0, 0.0823, 0, 0]]


def test_planar_2r_as_dh():
    dh = [[0, 0, 1.0, 0], [0, 0, 1.0, 0]]
    J = np.asarray(geometric_jacobian(dh, [0.0, np.pi / 2]))
    assert J.shape == (6, 2)
    close(J[:2, :], [[-1, -1], [1, 0]], 1e-9)
    close(J[5, :], [1, 1], 1e-9)


def test_ur5_shape():
    assert np.asarray(geometric_jacobian(_UR5, np.zeros(6))).shape == (6, 6)
