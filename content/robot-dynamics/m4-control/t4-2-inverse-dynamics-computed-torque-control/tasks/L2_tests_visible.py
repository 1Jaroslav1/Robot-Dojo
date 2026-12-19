import numpy as np


def test_static_holding_torque():
    # at rest on target the torque equals the gravity torque
    model = {"M": lambda q: np.eye(3), "b": lambda q, dq: np.zeros(3), "g": lambda q: np.array([1.0, 2.0, 3.0])}
    z = np.zeros(3)
    close(ctc(z, z, z, z, z, model, 100.0, 20.0), [1.0, 2.0, 3.0], 1e-9)
