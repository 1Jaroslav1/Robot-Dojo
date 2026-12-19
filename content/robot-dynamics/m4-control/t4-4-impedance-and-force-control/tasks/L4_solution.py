import numpy as np


def transition_matrix(k_env, Kf, m, D, dt):
    a = dt / m
    # v' = v + a(-D v - Kf k x_prev - k x)
    rv = np.array([-a * k_env, 1.0 - a * D, -a * Kf * k_env])
    rx = np.array([1.0, 0.0, 0.0]) + dt * rv
    return np.array([rx, rv, [1.0, 0.0, 0.0]])


def stability_limit(Kf, m, D, dt):
    rho = lambda k: np.max(np.abs(np.linalg.eigvals(transition_matrix(k, Kf, m, D, dt))))
    lo, hi = 0.0, 9.0                      # log10 bounds
    if rho(10 ** hi) < 1:
        return 10 ** hi
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if rho(10 ** mid) < 1:
            lo = mid
        else:
            hi = mid
    return 10 ** lo
