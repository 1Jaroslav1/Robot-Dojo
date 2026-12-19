import numpy as np


def test_lyapunov_value():
    M = np.array([[2.0, 0.5], [0.5, 1.0]]); Kp = np.diag([10.0, 4.0])
    close(lyapunov([1.0, -1.0], [0.1, 0.2], M, Kp), 1.0 + 0.05 + 0.08, 1e-9)


def test_rate_value():
    close(lyapunov_rate([1.0, 2.0], np.diag([3.0, 1.0])), -7.0, 1e-9)
