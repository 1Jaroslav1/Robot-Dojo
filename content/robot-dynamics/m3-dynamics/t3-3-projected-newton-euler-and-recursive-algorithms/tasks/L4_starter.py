from __future__ import annotations
import time
import numpy as np
from numpy.typing import ArrayLike, NDArray


def aba_planar(
    links: list,
    q: ArrayLike,
    qd: ArrayLike,
    tau: ArrayLike,
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        qd: shape (N,), where N can be any size
        tau: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO: three passes
    return np.zeros(len(links))


def forward_dynamics_crba(
    links: list,
    q: NDArray[np.float64],
    qd: NDArray[np.float64],
    tau: NDArray[np.float64],
    g: float = 9.81,
) -> NDArray[np.float64]:
    """Args:
        q: shape (N,), where N can be any size
        qd: shape (N,), where N can be any size
        tau: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    # TODO: build M and b + g, then solve
    return np.zeros(len(links))


def benchmark(n_list: ArrayLike, repeats: int = 3) -> dict:
    """Args:
        n_list: shape (2,)
    """
    # TODO: time aba_planar and forward_dynamics_crba for each n
    return {}
