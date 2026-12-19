import numpy as np


def pendulum_energy(q, qd, l=1.0, g=9.81):
    return 0.0 * np.asarray(q)  # TODO


def explicit_euler_pendulum(q0, qd0, dt, n_steps, l=1.0, g=9.81):
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    # TODO
    return Q, QD
