import numpy as np


def test_error_zero_at_target():
    close(attitude_error(np.eye(3), np.eye(3)), np.zeros(3), 1e-12)
