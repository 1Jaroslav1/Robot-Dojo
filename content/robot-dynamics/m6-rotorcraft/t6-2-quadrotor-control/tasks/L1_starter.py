import numpy as np


def hover_linearisation(m, J, g=9.81):
    """Return (A, B): A is 6x6, B is 6x2, the Jacobians of f at hover.

    state (x, z, theta, xd, zd, thetad), input (dT, tau).
    """
    # TODO: positions integrate velocities; differentiate the accelerations at theta = 0, T = m g
    raise NotImplementedError("hover_linearisation")
