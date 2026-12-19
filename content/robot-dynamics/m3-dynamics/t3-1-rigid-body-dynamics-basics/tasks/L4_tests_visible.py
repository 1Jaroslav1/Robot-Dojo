import numpy as np


def test_energy_value():
    close(energy([1.0, 2.0, 3.0], [1.0, 1.0, 1.0]), 3.0, 1e-12)


def test_drift_returns_dict():
    d = drift([1.0, 2.0, 3.0], [0.3, 1.0, 0.5], 0.01, 10, "rk4")
    assert set(d) >= {"energy", "momentum"}
