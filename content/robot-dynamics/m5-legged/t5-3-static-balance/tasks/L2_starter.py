from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray

def distribute_weight(
    feet: NDArray[np.float64],
    com: ArrayLike,
    mass: float,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Vertical foot forces f (4,), minimum-norm solution of the balance equations.

    Args:
        feet: shape (4, 3)
        com: shape (3,)

    Returns:
        shape (4,)
    """
    # TODO: build A (3x4) and b (3,), solve with np.linalg.pinv or lstsq
    raise NotImplementedError("distribute_weight")
