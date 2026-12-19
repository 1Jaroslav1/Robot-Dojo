import numpy as np


def test_lambda_zero_far_from_singularity():
    assert adaptive_lambda(0.2, 0.05, 0.1) == 0.0
    assert abs(adaptive_lambda(0.0, 0.05, 0.1) - 0.1) < 1e-12
