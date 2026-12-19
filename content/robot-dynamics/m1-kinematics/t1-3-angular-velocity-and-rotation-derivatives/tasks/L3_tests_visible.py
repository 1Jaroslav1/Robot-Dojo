import numpy as np


def test_E_at_zero():
    close(E_zyx([0.0, 0.0, 0.0]), [[0, 0, 1], [0, 1, 0], [1, 0, 0]], 1e-12)
