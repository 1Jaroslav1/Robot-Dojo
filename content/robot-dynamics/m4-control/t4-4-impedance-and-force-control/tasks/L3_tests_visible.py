import numpy as np


def test_returns_two_torques():
    model = {"M": lambda q: np.eye(2), "b": lambda q, dq: np.zeros(2), "g": lambda q: np.zeros(2),
             "J": lambda q: np.eye(2), "Jdot_dq": lambda q, dq: np.zeros(2), "fk": lambda q: np.array([0.6, -0.3])}
    tau = np.asarray(hybrid_controller(np.zeros(2), np.zeros(2), 0.6, 0.0, 0.0, 10.0, 10.0, model), float)
    assert tau.shape == (2,)
    assert tau[1] < 0, "with J = I the normal torque must press down (negative y)"
