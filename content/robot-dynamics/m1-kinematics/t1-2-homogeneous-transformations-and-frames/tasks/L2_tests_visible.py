import numpy as np


def test_translation_only():
    T = np.eye(4)
    T[:3, 3] = [1.0, 2.0, 3.0]
    close(inv_T(T)[:3, 3], [-1.0, -2.0, -3.0], 1e-12)
