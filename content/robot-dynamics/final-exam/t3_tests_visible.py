import numpy as np


def test_returns_two_torques():
    tau = np.asarray(computed_torque(np.zeros(2), np.zeros(2), np.zeros(2), np.zeros(2), np.zeros(2)), float)
    assert tau.shape == (2,), f"expected shape (2,), got {tau.shape}"


def test_holds_arm_at_rest():
    q = np.array([0.4, -0.2])
    tau = computed_torque(q, np.zeros(2), q, np.zeros(2), np.zeros(2))
    close(tau, model_g(q), 1e-9)
