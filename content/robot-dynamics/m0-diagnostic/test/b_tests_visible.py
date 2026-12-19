import numpy as np


def test_energy_formula():
    close(energy(np.pi, 0.0, 1.0, 1.0, 9.81), 2 * 9.81, 1e-12)
    close(energy(0.0, 2.0, 1.0, 0.5, 9.81), 0.5, 1e-12)
