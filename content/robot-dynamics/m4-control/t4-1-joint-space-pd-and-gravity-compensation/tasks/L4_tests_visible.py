import numpy as np


def test_output_is_saturated():
    step = make_pid(20.0, 30.0, 2.0, 6.0, 1e-3)
    assert abs(step(0.0, 0.0, 5.0)) <= 6.0 + 1e-12, "|tau| must not exceed tau_max"
