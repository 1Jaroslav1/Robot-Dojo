from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def allocation_matrix(L: float, c: float) -> NDArray[np.float64]:
    """4x4 matrix A with [T, tau_x, tau_y, tau_z] = A @ [f1, f2, f3, f4].

    Rotors: 1 front-right (+d,-d) CCW, 2 front-left (+d,+d) CW,
            3 rear-left (-d,+d) CCW, 4 rear-right (-d,-d) CW, d = L/sqrt(2).

    Returns:
        shape (4, 4)
    """
    # TODO: row 0 thrust, rows 1-2 r x f (tau_x = y f, tau_y = -x f), row 3 yaw -c/+c
    raise NotImplementedError("allocation_matrix")


def rotor_forces(wrench: ArrayLike, L: float, c: float) -> NDArray[np.float64]:
    """Rotor thrusts [f1..f4] that produce wrench = [T, tau_x, tau_y, tau_z].

    Args:
        wrench: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO: solve A f = wrench (np.linalg.solve)
    raise NotImplementedError("rotor_forces")
