from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def rnea_planar(
    links: list,
    q: ArrayLike,
    qd: ArrayLike,
    qdd: ArrayLike,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        qd: shape (N,), where N can be any size
        qdd: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    n = len(links)
    tau = np.zeros(n)
    # TODO: forward pass (velocities, accelerations), backward pass (forces, moments)
    return tau
