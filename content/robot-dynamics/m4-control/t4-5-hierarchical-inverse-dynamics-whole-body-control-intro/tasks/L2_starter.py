from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def nullspace_two_tasks(
    J1: NDArray[np.float64],
    b1: ArrayLike,
    J2: NDArray[np.float64],
    b2: ArrayLike,
) -> NDArray[np.float64]:
    """Strict priority: task 1 (J1 ddq = b1) first, task 2 (J2 ddq = b2) only in
    the null space of task 1:
        ddq1 = J1^+ b1,  N1 = I - J1^+ J1
        ddq  = ddq1 + N1 (J2 N1)^+ (b2 - J2 ddq1)
    Use pseudo-inverses. J2 N1 is rank deficient by construction, so cut tiny
    singular values: np.linalg.pinv(J2 @ N1, 1e-10) (second argument = rcond).

    Args:
        J1: shape (N, M), where N and M can be any size
        b1: shape (N,), where N can be any size
        J2: shape (N, M), where N and M can be any size
        b2: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    return np.zeros(np.shape(J1)[1])


def torques(M: NDArray[np.float64], h: NDArray[np.float64], ddq: ArrayLike) -> NDArray[np.float64]:
    """Inverse dynamics: tau = M ddq + h, with h = b + g.

    Args:
        M: shape (2, 2)
        h: shape (2,)
        ddq: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(len(h))
