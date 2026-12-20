from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

def gait_params(gait: str) -> tuple[NDArray[np.float64], float]:
    """(offsets (4,), duty) for "trot", "pace", "bound" or "walk".

    Returns:
        ((4,), ·)
    """
    # TODO
    raise NotImplementedError("gait_params")


def gait_table(gait: str, n: int) -> NDArray[np.int64]:
    """(n, 4) array of 0/1 contact flags, legs LF, RF, LH, RH.

    Returns:
        shape (N, 4), where N can be any size
    """
    # TODO
    raise NotImplementedError("gait_table")
