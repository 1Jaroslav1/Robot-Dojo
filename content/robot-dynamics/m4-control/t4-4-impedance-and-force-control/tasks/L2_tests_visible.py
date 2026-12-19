import numpy as np


def test_spring_force_mapped_by_JT():
    J = np.array([[-0.4, -0.1], [0.6, 0.3]])
    model = {"J": lambda q: J, "fk": lambda q: np.array([0.5, 0.2]), "g": lambda q: np.zeros(2),
             "M": lambda q: np.eye(2), "b": lambda q, dq: np.zeros(2), "Jdot_dq": lambda q, dq: np.zeros(2)}
    tau = impedance_controller(np.zeros(2), np.zeros(2), [0.51, 0.2], model, np.diag([100.0, 100.0]), np.eye(2))
    close(tau, J.T @ np.array([1.0, 0.0]), 1e-9)
