import numpy as np


def test_quintic_midpoint():
    s, sd = quintic_scaling(1.0, 2.0)
    assert abs(s - 0.5) < 1e-12 and abs(sd - 0.9375) < 1e-12
