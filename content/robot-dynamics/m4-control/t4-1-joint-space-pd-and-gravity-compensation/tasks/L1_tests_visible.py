import numpy as np


def test_gains_example():
    Kp, Kd = critical_pd_gains(1.0, 0.5, 8.0)
    close([Kp, Kd], [16.0, 4.0], 1e-6)


def test_torque_holds_horizontal():
    # at q = q_d = 0 and rest, the torque must cancel gravity: m g l = 4.905 N m
    close(pd_gravity_torque(0.0, 0.0, 0.0, 16.0, 4.0, 1.0, 0.5), 4.905, 1e-6)
