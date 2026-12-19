import numpy as np


def energy(I_diag, w):
    return 0.0  # TODO


def momentum_norm(I_diag, w):
    return 0.0  # TODO


def step_euler(I_diag, w, dt):
    return np.asarray(w, dtype=float)  # TODO


def step_rk4(I_diag, w, dt):
    return np.asarray(w, dtype=float)  # TODO


def drift(I_diag, w0, dt, n_steps, method):
    # TODO: integrate, then return relative drifts
    return {"energy": 0.0, "momentum": 0.0}
