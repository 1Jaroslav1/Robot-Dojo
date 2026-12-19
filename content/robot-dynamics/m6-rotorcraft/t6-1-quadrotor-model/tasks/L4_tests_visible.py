import numpy as np


def test_lag_one_time_constant():
    w = rotor_lag_step(np.zeros(4), np.full(4, 1000.0), 0.03, 0.03)
    close(w, np.full(4, 1000 * (1 - np.exp(-1))), 1e-6)
