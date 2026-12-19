import numpy as np


def step_rotmat(C, omega_B, dt):
    """One forward-Euler step of C_dot = C @ skew(omega_B)."""
    raise NotImplementedError


def step_quat(q, omega_B, dt):
    """One forward-Euler step of q_dot = 0.5 * q (x) (0, omega_B). Do not normalise."""
    raise NotImplementedError


def reorthonormalize(C):
    """Closest rotation matrix to C (via SVD)."""
    raise NotImplementedError


def drift_histories(omega_B, dt, T):
    """Return (orth_err, norm_err), numpy arrays of length round(T/dt) + 1."""
    raise NotImplementedError
