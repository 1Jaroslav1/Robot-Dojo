from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def ctc(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    q_d: NDArray[np.float64],
    dq_d: NDArray[np.float64],
    ddq_d: NDArray[np.float64],
    model: dict,
    Kp: ArrayLike,
    Kd: ArrayLike,
) -> NDArray[np.float64]:
    """Computed-torque control:
        tau = M(q) (ddq_d + Kd (dq_d - dq) + Kp (q_d - q)) + b(q, dq) + g(q)
    model["M"](q), model["b"](q, dq), model["g"](q) give the arm model.
    Kp, Kd: scalars or n x n matrices.

    Args:
        q: shape (3,)
        dq: shape (3,)
        q_d: shape (3,)
        dq_d: shape (3,)
        ddq_d: shape (3,)
        Kp: a number or (3, 3)
        Kd: a number or (3, 3)

    Returns:
        shape (3,)
    """
    # TODO
    return np.zeros(len(q))
