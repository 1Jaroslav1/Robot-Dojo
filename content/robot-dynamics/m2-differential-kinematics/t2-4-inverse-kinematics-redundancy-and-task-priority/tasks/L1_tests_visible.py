import numpy as np


def test_worked_example():
    s = ik_2r((1.0, 1.0), 1.0, 1.0)
    close(s[0], [0.0, np.pi / 2], 1e-9)
    close(s[1], [np.pi / 2, -np.pi / 2], 1e-9)
