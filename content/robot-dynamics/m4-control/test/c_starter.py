import numpy as np


def osc_torque(J, M, dJdq, b, g, x, dx, x_d, dx_d, ddx_d, Kp, Kd):
    """Return (Lambda, tau) for operational-space control at one state:
        Lambda = (J M^-1 J^T)^-1
        a* = ddx_d + Kd (dx_d - dx) + Kp (x_d - x)
        F = Lambda (a* - dJdq) + Lambda J M^-1 b + Lambda J M^-1 g
        tau = J^T F
    (square J: no null space.)"""
    # TODO
    return np.zeros((2, 2)), np.zeros(2)
