import numpy as np


def test_rz_90_maps_x_to_y():
    close(np.asarray(rot_z(np.pi / 2), float) @ np.array([1.0, 0.0, 0.0]), [0.0, 1.0, 0.0], 1e-12)


def test_shapes():
    for f in (rot_x, rot_y, rot_z):
        close(np.asarray(f(0.1), float).shape, (3, 3), 0)
