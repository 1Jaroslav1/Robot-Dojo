import numpy as np


def hat(w):
    """3-vector -> skew-symmetric matrix."""
    # TODO
    raise NotImplementedError("hat")


def vee(S):
    """Skew-symmetric matrix -> 3-vector (inverse of hat)."""
    # TODO
    raise NotImplementedError("vee")


def attitude_error(R, R_d):
    """e_R = 1/2 vee(R_d^T R - R^T R_d)."""
    # TODO
    raise NotImplementedError("attitude_error")


def so3_control(R, omega, R_d, J, kR, kW):
    """Body torque -kR e_R - kW omega + omega x J omega (desired body rate = 0)."""
    # TODO
    raise NotImplementedError("so3_control")


def desired_rotation(a_des, yaw, g=9.81):
    """Desired attitude R_d and thrust per unit mass for a desired world acceleration and yaw.
    b3 along a_des + g e_z, b2 = b3 x b1c / |...| with b1c = (cos yaw, sin yaw, 0), b1 = b2 x b3."""
    # TODO
    raise NotImplementedError("desired_rotation")
