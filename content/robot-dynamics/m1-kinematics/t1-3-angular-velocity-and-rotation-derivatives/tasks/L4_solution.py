import numpy as np


def rodrigues(omega, dt):
    w = np.asarray(omega, float)
    S = np.array([[0.0, -w[2], w[1]], [w[2], 0.0, -w[0]], [-w[1], w[0], 0.0]]) * dt
    th = np.linalg.norm(w) * dt
    if th < 1e-8:
        return np.eye(3) + S + 0.5 * S @ S
    K = S / th
    return np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * K @ K


def integrate_expmap(C0, omega_B, dt, n):
    E = rodrigues(omega_B, dt)
    C = np.asarray(C0, float).copy()
    for _ in range(int(n)):
        C = C @ E
    return C
