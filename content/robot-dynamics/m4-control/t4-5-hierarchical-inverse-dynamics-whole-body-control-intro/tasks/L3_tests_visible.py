import numpy as np


def test_loose_limits_match_projection():
    J1 = np.array([[1.0, 0.0, 0.0]]); J2 = np.array([[1.0, 1.0, 0.0], [0.0, 0.0, 1.0]])
    ddq, tau = hqp_two_tasks(J1, np.array([1.0]), J2, np.array([3.0, -1.0]), np.eye(3), np.zeros(3),
                             -100 * np.ones(3), 100 * np.ones(3))
    close(ddq, [1.0, 2.0, -1.0], 1e-4)
