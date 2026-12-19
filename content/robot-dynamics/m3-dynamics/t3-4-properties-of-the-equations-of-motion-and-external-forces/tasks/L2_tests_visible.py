import numpy as np


def test_C_zero_when_q2_zero():
    close(C_2r([0.3, 0.0], [1.0, 2.0], 1.0, 1.0, 1.0, 1.0), np.zeros((2, 2)), 1e-12)
