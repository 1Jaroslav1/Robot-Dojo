import numpy as np


def test_rhs_value():
    close(oscillator_rhs(0.5, 2.0)(0.0, np.array([1.0, 1.0])), [1.0, -2.0 * 0.5 * 2.0 - 4.0], 1e-12)
