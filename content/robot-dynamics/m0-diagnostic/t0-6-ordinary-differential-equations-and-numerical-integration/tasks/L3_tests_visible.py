import numpy as np


def test_stability_limit_scalar():
    close(max_stable_dt_euler(-50.0), 0.04, 1e-12)
