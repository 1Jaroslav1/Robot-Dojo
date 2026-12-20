from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import ArrayLike, NDArray

# Dormand–Prince 5(4) tableau
_C = np.array([0.0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1.0, 1.0])
_A = [
    [],
    [1 / 5],
    [3 / 40, 9 / 40],
    [44 / 45, -56 / 15, 32 / 9],
    [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
    [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
    [35 / 384, 0.0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
]
_B5 = np.array([35 / 384, 0.0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0.0])
_B4 = np.array([5179 / 57600, 0.0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40])


def dopri_step(
    f: Callable,
    t: float,
    x: NDArray[np.float64],
    h: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """One Dormand–Prince step from (t, x) with step h.
    Returns (x5, err): the 5th-order solution and the error estimate x5 - x4 (both arrays like x).

    Args:
        x: shape (N,), where N can be any size

    Returns:
        ((N,), (N,))
    """
    raise NotImplementedError


def rk45(
    f: Callable,
    t0: float,
    x0: ArrayLike,
    t1: float,
    rtol: float = 1e-6,
    atol: float = 1e-9,
    h0=None,
) -> dict:
    """Adaptive Dormand–Prince integration from t0 to t1 (the last step lands exactly on t1).
    Returns {"t": (k,), "x": (k, dim), "n_accepted": int, "n_rejected": int, "n_feval": int}.

    Args:
        x0: shape (N,), where N can be any size
    """
    raise NotImplementedError
