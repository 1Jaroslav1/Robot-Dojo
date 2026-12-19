import numpy as np


def test_rhs_zero_for_pure_principal_spin():
    close(euler_rhs([1.0, 2.0, 3.0], [0.0, 0.0, 4.0]), [0.0, 0.0, 0.0], 1e-12)


def test_output_shape():
    W = np.asarray(simulate_torque_free([1.0, 2.0, 3.0], [0.1, 1.0, 0.1], 0.01, 10))
    assert W.shape == (11, 3), f"shape {W.shape}"
