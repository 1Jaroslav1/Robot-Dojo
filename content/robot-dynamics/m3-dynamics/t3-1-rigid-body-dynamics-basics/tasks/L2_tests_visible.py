import numpy as np


def test_identity_rotation_keeps_inertia():
    I = np.diag([1.0, 2.0, 3.0])
    close(rotate_inertia(np.eye(3), I), I, 1e-12)


def test_rod_shift_gives_end_inertia():
    m, L = 2.0, 0.6
    I_c = np.diag([0.0, m * L * L / 12, m * L * L / 12])   # rod along x
    I_end = shift_inertia(I_c, m, np.array([L / 2, 0.0, 0.0]))
    close(I_end[1, 1], m * L * L / 3, 1e-12)
