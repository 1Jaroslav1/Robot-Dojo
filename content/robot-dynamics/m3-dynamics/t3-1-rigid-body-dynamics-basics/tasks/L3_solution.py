import numpy as np


def euler_rhs(I_diag, w):
    I = np.asarray(I_diag, dtype=float)
    w = np.asarray(w, dtype=float)
    return -np.cross(w, I * w) / I


def simulate_torque_free(I_diag, w0, dt, n_steps):
    out = np.zeros((n_steps + 1, 3))
    w = np.asarray(w0, dtype=float)
    out[0] = w
    for k in range(n_steps):
        k1 = euler_rhs(I_diag, w)
        k2 = euler_rhs(I_diag, w + 0.5 * dt * k1)
        k3 = euler_rhs(I_diag, w + 0.5 * dt * k2)
        k4 = euler_rhs(I_diag, w + dt * k3)
        w = w + dt / 6.0 * (k1 + 2 * k2 + 2 * k3 + k4)
        out[k + 1] = w
    return out
