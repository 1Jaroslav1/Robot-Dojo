import numpy as np

G = 9.81
L1, L2 = 0.5, 0.5      # link lengths [m]
M1, M2 = 1.5, 1.0      # point masses at the tips of link 1 and link 2 [kg]
TAU_MAX = 40.0         # the motors saturate at +-40 N m


def gravity(q):
    """g(q) of this 2R arm (q from +x, gravity -y)."""
    # TODO
    return np.zeros(2)


def controller(q, dq, q_d):
    """PD + gravity compensation with gains of your choice. Return tau (2,)."""
    # TODO
    return np.zeros(2)
