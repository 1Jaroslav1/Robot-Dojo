from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def task_priority_step(tasks: list, rcond: float = 1e-6) -> NDArray[np.float64]:
    """tasks: list of (J_k, xdot_k), highest priority first. Returns qdot.

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError
