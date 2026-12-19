import numpy as np


def cartpole_M(q, mc, mp, l):
    return np.eye(2)  # TODO


def cartpole_b(q, qd, mc, mp, l):
    return np.zeros(2)  # TODO


def cartpole_g(q, mc, mp, l, g=9.81):
    return np.zeros(2)  # TODO


def simulate_cartpole(q0, qd0, F, dt, n_steps, mc, mp, l):
    Q = np.zeros((n_steps + 1, 2)); QD = np.zeros((n_steps + 1, 2))
    Q[0], QD[0] = q0, qd0
    # TODO: RK4 on (q, qd) with qdd = M^-1 (tau - b - g), tau = (F, 0)
    return Q, QD
