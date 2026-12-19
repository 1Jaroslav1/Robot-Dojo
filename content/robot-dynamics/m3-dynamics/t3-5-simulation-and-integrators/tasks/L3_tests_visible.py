import numpy as np


def test_limit_inactive_inside_range():
    close(limit_torque(0.2, 1.0, -1.0, 1.0, 100.0, 1.0), 0.0, 1e-12)


def test_viscous_only():
    close(friction_torque(2.0, 0.5, 0.0), -1.0, 1e-12)
