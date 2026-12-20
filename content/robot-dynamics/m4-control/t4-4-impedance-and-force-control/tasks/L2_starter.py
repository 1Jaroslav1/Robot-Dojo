from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def impedance_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    x0: ArrayLike,
    model: dict,
    K: NDArray[np.float64],
    D: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Cartesian impedance (spring K, damper D at the tip) with gravity compensation:
        tau = J^T (K (x0 - x) - D dx) + g(q),   x = fk(q), dx = J dq
    model: M, b, g, J (2 x n), Jdot_dq, fk. K, D: 2x2.

    Args:
        q: shape (2,)
        dq: shape (2,)
        x0: shape (2,)
        K: shape (2, 2)
        D: shape (2, 2)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(len(q))
