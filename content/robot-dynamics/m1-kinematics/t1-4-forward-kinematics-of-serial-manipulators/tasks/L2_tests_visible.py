import numpy as np


def test_example():
    p = np.asarray(fk_3r([0.0, np.pi / 2, np.pi / 2], [1.0, 1.0, 1.0]), float)
    close(p[:2], [0.0, 1.0], 1e-12)
    close([np.cos(p[2]), np.sin(p[2])], [-1.0, 0.0], 1e-12)
