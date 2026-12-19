import numpy as np


def allocation_matrix(L, c):
    """4x4 matrix A with [T, tau_x, tau_y, tau_z] = A @ [f1, f2, f3, f4]."""
    d = L / np.sqrt(2.0)
    pos = np.array([[d, -d], [d, d], [-d, d], [-d, -d]])
    spin = np.array([1.0, -1.0, 1.0, -1.0])  # +1 = CCW seen from above
    A = np.zeros((4, 4))
    A[0] = 1.0
    A[1] = pos[:, 1]
    A[2] = -pos[:, 0]
    A[3] = -c * spin
    return A


def rotor_forces(wrench, L, c):
    """Rotor thrusts [f1..f4] that produce wrench = [T, tau_x, tau_y, tau_z]."""
    return np.linalg.solve(allocation_matrix(L, c), np.asarray(wrench, float))
