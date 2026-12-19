import numpy as np


def energy(q, qd, l=1.0, g=9.81):
    return 0.5 * l * l * np.asarray(qd) ** 2 - g * l * np.cos(q)


def step(method, q, qd, dt, l=1.0, g=9.81):
    # TODO: "euler", "symplectic", "rk4"
    return q, qd


def simulate(method, q0, qd0, dt, n_steps, l=1.0, g=9.81):
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    for k in range(n_steps):
        Q[k + 1], QD[k + 1] = step(method, Q[k], QD[k], dt, l, g)
    return Q, QD
