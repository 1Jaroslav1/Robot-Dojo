import numpy as np


def test_rod_example():
    close(rod_end(2.0, 0.6), 0.24, 1e-12)


def test_box_is_diagonal():
    I = np.asarray(box_com(1.0, 1.0, 2.0, 3.0), dtype=float)
    assert I.shape == (3, 3), "box_com must return a 3x3 array"
    close(I - np.diag(np.diag(I)), np.zeros((3, 3)), 1e-12)
