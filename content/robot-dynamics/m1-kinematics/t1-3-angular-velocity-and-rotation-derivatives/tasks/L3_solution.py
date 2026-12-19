import numpy as np


def E_zyx(chi):
    z, y, x = chi
    cz, sz, cy, sy = np.cos(z), np.sin(z), np.cos(y), np.sin(y)
    return np.array([[0.0, -sz, cy * cz], [0.0, cz, cy * sz], [1.0, 0.0, -sy]])


def euler_rates(chi, omega_I):
    return np.linalg.solve(E_zyx(chi), np.asarray(omega_I, float))


def is_singular_zyx(chi, tol=1e-6):
    return bool(abs(np.cos(chi[1])) < tol)
