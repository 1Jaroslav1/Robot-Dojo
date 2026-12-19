import numpy as np


def E_zyx(chi):
    z, y, x = chi
    return np.array([[0.0, -np.sin(z), np.cos(y) * np.cos(z)],
                     [0.0, np.cos(z), np.cos(y) * np.sin(z)],
                     [1.0, 0.0, -np.sin(y)]])


def zyx_is_singular(chi, tol=1e-6):
    return bool(abs(np.linalg.det(E_zyx(chi))) < tol)


def analytic_jacobian_zyx(J, chi):
    if zyx_is_singular(chi):
        raise ValueError("ZYX parametrisation is singular (pitch = +-90 deg)")
    J = np.asarray(J, float)
    return np.vstack([J[:3], np.linalg.solve(E_zyx(chi), J[3:])])


SINGULAR_PITCHES = [-np.pi / 2, np.pi / 2]
