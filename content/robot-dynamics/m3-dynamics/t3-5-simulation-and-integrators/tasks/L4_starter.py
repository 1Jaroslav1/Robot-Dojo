from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def contact_force(y: float, v: float, r: float, k: float, c: float) -> float:
    return 0.0  # TODO


def simulate_ball(
    y0: float,
    v0: float,
    dt: float,
    n_steps: int,
    m: float,
    r: float,
    k: float,
    c: float,
    g: float = 9.81,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Returns:
        ((4001,), (4001,))
    """
    Y = np.zeros(n_steps + 1); V = np.zeros(n_steps + 1)
    Y[0], V[0] = y0, v0
    # TODO
    return Y, V
