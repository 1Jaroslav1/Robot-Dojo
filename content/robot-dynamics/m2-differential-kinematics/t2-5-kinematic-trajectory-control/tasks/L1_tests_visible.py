import numpy as np


def test_example():
    qd = [np.cos(np.pi / 4), 0, 0, np.sin(np.pi / 4)]
    close(quat_error(qd, [1, 0, 0, 0]), [0, 0, np.pi / 2], 1e-9)
