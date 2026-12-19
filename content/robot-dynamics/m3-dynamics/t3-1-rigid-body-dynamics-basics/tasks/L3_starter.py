import numpy as np


def euler_rhs(I_diag, w):
    """Body-frame angular acceleration of a torque-free body."""
    # TODO: w_dot = I^-1 ( - w x (I w) )
    return np.zeros(3)


def simulate_torque_free(I_diag, w0, dt, n_steps):
    """RK4 integration; returns array (n_steps + 1, 3)."""
    out = np.zeros((n_steps + 1, 3))
    out[0] = w0
    # TODO: RK4 loop
    for k in range(n_steps):
        out[k + 1] = out[k]
    return out
