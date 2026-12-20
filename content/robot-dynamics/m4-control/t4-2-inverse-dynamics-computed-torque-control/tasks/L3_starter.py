from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import ArrayLike, NDArray


def ctc(q, dq, q_d, dq_d, ddq_d, model, Kp, Kd):
    """Computed-torque control (as in L2). The grader hands you a model whose
    masses are wrong by a factor (1 + delta); the plant keeps the true masses."""
    # TODO
    return np.zeros(len(q))


def rms_sweep(simulate: Callable, deltas: ArrayLike) -> NDArray[np.float64]:
    """simulate(delta) runs your ctc on the 3-DoF arm with model masses scaled
    by (1 + delta) and returns (t, q, q_d): arrays of shape (N,), (N, 3), (N, 3).
    Return an array with the tracking RMS for each delta:
        rms = sqrt(mean over all samples and joints of (q - q_d)^2).

    Args:
        deltas: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    return np.zeros(len(deltas))
