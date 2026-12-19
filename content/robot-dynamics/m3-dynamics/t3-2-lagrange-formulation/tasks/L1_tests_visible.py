import numpy as np


def test_hanging_at_rest_needs_no_torque():
    close(pendulum_tau(0.0, 0.0, 1.0, 1.0), 0.0, 1e-12)


def test_horizontal_holding_torque():
    # arm horizontal (q = pi/2): tau = m g l
    close(pendulum_tau(np.pi / 2, 0.0, 2.0, 0.5), 2.0 * 9.81 * 0.5, 1e-12)
