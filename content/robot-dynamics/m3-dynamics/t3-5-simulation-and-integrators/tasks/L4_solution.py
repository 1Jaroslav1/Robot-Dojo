import numpy as np


def contact_force(y, v, r, k, c):
    d = r - y
    if d <= 0:
        return 0.0
    return max(0.0, k * d - c * v)


def simulate_ball(y0, v0, dt, n_steps, m, r, k, c, g=9.81):
    Y = np.zeros(n_steps + 1); V = np.zeros(n_steps + 1)
    y, v = float(y0), float(v0); Y[0], V[0] = y, v
    for i in range(n_steps):
        v = v + dt * (contact_force(y, v, r, k, c) / m - g)
        y = y + dt * v
        Y[i + 1], V[i + 1] = y, v
    return Y, V
