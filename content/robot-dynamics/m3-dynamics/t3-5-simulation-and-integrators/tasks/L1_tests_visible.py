import numpy as np


def test_first_step():
    Q, QD = explicit_euler_pendulum(1.0, 0.0, 0.01, 1)
    close(Q, [1.0, 1.0], 1e-12)
    close(QD, [0.0, -0.0981 * np.sin(1.0)], 1e-12)
