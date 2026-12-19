import numpy as np


def allocation_matrix(L, c):
    """4x4 matrix A with [T, tau_x, tau_y, tau_z] = A @ [f1, f2, f3, f4].

    Rotors: 1 front-right (+d,-d) CCW, 2 front-left (+d,+d) CW,
            3 rear-left (-d,+d) CCW, 4 rear-right (-d,-d) CW, d = L/sqrt(2).
    """
    # TODO: row 0 thrust, rows 1-2 r x f (tau_x = y f, tau_y = -x f), row 3 yaw -c/+c
    raise NotImplementedError("allocation_matrix")


def rotor_forces(wrench, L, c):
    """Rotor thrusts [f1..f4] that produce wrench = [T, tau_x, tau_y, tau_z]."""
    # TODO: solve A f = wrench (np.linalg.solve)
    raise NotImplementedError("rotor_forces")
