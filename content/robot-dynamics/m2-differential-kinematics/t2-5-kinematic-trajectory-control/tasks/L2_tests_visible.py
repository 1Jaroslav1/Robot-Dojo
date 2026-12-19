import numpy as np


def test_reference_at_zero():
    p, v = circle_reference(0.0, [0.5, 0.2], 0.1, 2.0)
    close(p, [0.6, 0.2], 1e-12)
    close(v, [0.0, 0.1 * np.pi], 1e-12)
