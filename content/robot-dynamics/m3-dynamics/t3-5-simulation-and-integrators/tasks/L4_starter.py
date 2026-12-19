import numpy as np


def contact_force(y, v, r, k, c):
    return 0.0  # TODO


def simulate_ball(y0, v0, dt, n_steps, m, r, k, c, g=9.81):
    Y = np.zeros(n_steps + 1); V = np.zeros(n_steps + 1)
    Y[0], V[0] = y0, v0
    # TODO
    return Y, V
