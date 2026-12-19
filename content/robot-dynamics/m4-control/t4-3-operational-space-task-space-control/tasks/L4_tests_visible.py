import numpy as np


def test_kinematic_at_rest_on_target_is_gravity():
    J = np.array([[-0.5, -0.2, -0.1], [0.7, 0.3, 0.1]])
    model = {"M": lambda q: np.eye(3), "b": lambda q, dq: np.zeros(3), "g": lambda q: np.array([3.0, 1.0, 0.5]),
             "J": lambda q: J, "Jdot_dq": lambda q, dq: np.zeros(2), "fk": lambda q: np.array([0.4, 0.2])}
    close(kinematic_controller(np.zeros(3), np.zeros(3), [0.4, 0.2], np.zeros(2), model, 200.0, 20.0), [3.0, 1.0, 0.5], 1e-9)
