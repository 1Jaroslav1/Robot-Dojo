import numpy as np


def attitude_torque(rpy, omega, rpy_des, J, k_angle, k_rate):
    """Cascaded attitude controller. Returns the body torque (3,)."""
    # TODO 1: wrapped angle error -> desired rate (outer P)
    # TODO 2: rate error -> J @ (k_rate * err) + omega x J omega (inner P)
    raise NotImplementedError("attitude_torque")
