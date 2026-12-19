import numpy as np

G = 9.81
L1, L2 = 0.6, 0.4      # link lengths [m]
M1, M2 = 2.0, 1.0      # point masses at the tip of link 1 and link 2 [kg]


def gravity(q):
    """g(q) of the 2R arm (q measured from +x, relative joint angles, gravity -y)."""
    # TODO
    return np.zeros(2)


def pd_controller(q, dq, q_d, Kp, Kd, compensate):
    """tau = Kp (q_d - q) - Kd dq  (+ g(q) when compensate is True). Kp, Kd: 2x2."""
    # TODO
    return np.zeros(2)


def pd_offset(q_d, Kp):
    """Steady-state error e = q_d - q_ss of PLAIN PD (no compensation).
    At rest Kp e = g(q_d - e); solve it (fixed-point iteration converges here)."""
    # TODO
    return np.zeros(2)
