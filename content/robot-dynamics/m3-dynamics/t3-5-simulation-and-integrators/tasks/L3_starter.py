import numpy as np


def friction_torque(qd, viscous, coulomb, eps=0.01):
    return 0.0  # TODO


def limit_torque(q, qd, q_min, q_max, k, c):
    return 0.0  # TODO


def simulate(q0, qd0, dt, n_steps, p):
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    # TODO: semi-implicit Euler with gravity, friction and limits
    return Q, QD
