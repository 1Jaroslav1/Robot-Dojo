import numpy as np


def test_holds_still_at_target():
    # a 2-link arm with unit-ish model at rest on its target: tau = g
    J = np.array([[-0.5, -0.2], [0.7, 0.3]])
    model = {"M": lambda q: np.eye(2), "b": lambda q, dq: np.zeros(2), "g": lambda q: np.array([3.0, 1.0]),
             "J": lambda q: J, "Jdot_dq": lambda q, dq: np.zeros(2), "fk": lambda q: np.array([0.4, 0.2])}
    tau = osc_controller(np.zeros(2), np.zeros(2), [0.4, 0.2], np.zeros(2), np.zeros(2), model, 400.0, 40.0, 2.0)
    close(tau, [3.0, 1.0], 1e-9)
