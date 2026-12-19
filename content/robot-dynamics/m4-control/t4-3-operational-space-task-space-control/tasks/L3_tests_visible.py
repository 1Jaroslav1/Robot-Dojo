import numpy as np


def test_angle_error_is_wrapped():
    # target angle 3.1, current angle -3.1: the short way is -0.083 rad, not +6.2
    J = np.eye(3, 4)
    model = {"M": lambda q: np.eye(4), "b": lambda q, dq: np.zeros(4), "g": lambda q: np.zeros(4),
             "J": lambda q: J, "Jdot_dq": lambda q, dq: np.zeros(3), "fk": lambda q: np.array([0.0, 0.0, -3.1])}
    tau = osc_pose_controller(np.zeros(4), np.zeros(4), [0.0, 0.0, 3.1], model, 100.0, 20.0, np.zeros(4), 0.0, 0.0)
    assert tau[2] < 0, "angle error must be wrapped to [-pi, pi)"
