import numpy as np


def test_M_hanging():
    close(cartpole_M([0.0, 0.0], 2.0, 0.5, 0.8), [[2.5, 0.4], [0.4, 0.32]], 1e-12)


def test_simulate_shapes():
    Q, QD = simulate_cartpole([0.0, 0.1], [0.0, 0.0], 0.0, 0.01, 5, 1.0, 0.2, 0.5)
    assert np.shape(Q) == (6, 2) and np.shape(QD) == (6, 2)
