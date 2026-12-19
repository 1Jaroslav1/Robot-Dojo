import numpy as np


def rodrigues(omega, dt):
    """exp(skew(omega) * dt) via Rodrigues' formula."""
    w = np.asarray(omega, float)
    K = np.array([[0.0, -w[2], w[1]], [w[2], 0.0, -w[0]], [-w[1], w[0], 0.0]])
    # first-order placeholder: not a rotation, not exact
    return np.eye(3) + K * dt


def integrate_expmap(C0, omega_B, dt, n):
    """Apply n steps C <- C @ rodrigues(omega_B, dt) starting from C0."""
    raise NotImplementedError
