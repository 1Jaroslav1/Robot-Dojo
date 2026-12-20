from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def euler_rhs(I_diag: ArrayLike, w: ArrayLike) -> NDArray[np.float64]:
    """Body-frame angular acceleration of a torque-free body.

    Args:
        I_diag: shape (3,)
        w: shape (3,)

    Returns:
        shape (3,)
    """
    # TODO: w_dot = I^-1 ( - w x (I w) )
    return np.zeros(3)


def simulate_torque_free(
    I_diag: ArrayLike,
    w0: ArrayLike,
    dt: float,
    n_steps: int,
) -> NDArray[np.float64]:
    """RK4 integration; returns array (n_steps + 1, 3).

    Args:
        I_diag: shape (3,)
        w0: shape (3,)

    Returns:
        shape (N, 3), where N can be any size
    """
    out = np.zeros((n_steps + 1, 3))
    out[0] = w0
    # TODO: RK4 loop
    for k in range(n_steps):
        out[k + 1] = out[k]
    return out
