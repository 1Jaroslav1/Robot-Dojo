import numpy as np


def test_returns_lambda_and_tau():
    Lam, tau = osc_torque(np.eye(2), 2 * np.eye(2), np.zeros(2), np.zeros(2), np.zeros(2), np.zeros(2), np.zeros(2),
                          np.zeros(2), np.zeros(2), np.zeros(2), np.eye(2), np.eye(2))
    close(Lam, 2 * np.eye(2), 1e-12)
    close(tau, [0.0, 0.0], 1e-12)
