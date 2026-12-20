from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def energy(I_diag: ArrayLike, w: ArrayLike) -> float:
    """Args:
        I_diag: shape (3,)
        w: shape (3,)
    """
    return 0.0  # TODO


def momentum_norm(I_diag: NDArray[np.float64], w: NDArray[np.float64]) -> float:
    """Args:
        I_diag: shape (3,)
        w: shape (3,)
    """
    return 0.0  # TODO


def step_euler(
    I_diag: NDArray[np.float64],
    w: NDArray[np.float64],
    dt: float,
) -> NDArray[np.float64]:
    """Args:
        I_diag: shape (3,)
        w: shape (3,)

    Returns:
        shape (3,)
    """
    return np.asarray(w, dtype=float)  # TODO


def step_rk4(I_diag: NDArray[np.float64], w: NDArray[np.float64], dt: float) -> NDArray[np.float64]:
    """Args:
        I_diag: shape (3,)
        w: shape (3,)

    Returns:
        shape (3,)
    """
    return np.asarray(w, dtype=float)  # TODO


def drift(I_diag: ArrayLike, w0: ArrayLike, dt: float, n_steps: int, method: str) -> dict:
    """Args:
        I_diag: shape (3,)
        w0: shape (3,)
    """
    # TODO: integrate, then return relative drifts
    return {"energy": 0.0, "momentum": 0.0}
