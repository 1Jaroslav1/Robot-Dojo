from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def step_rotmat(C: NDArray[np.float64], omega_B: ArrayLike, dt: float) -> NDArray[np.float64]:
    """One forward-Euler step of C_dot = C @ skew(omega_B).

    Args:
        C: shape (3, 3)
        omega_B: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def step_quat(q: ArrayLike, omega_B: ArrayLike, dt: float) -> NDArray[np.float64]:
    """One forward-Euler step of q_dot = 0.5 * q (x) (0, omega_B). Do not normalise.

    Args:
        q: shape (4,)
        omega_B: shape (3,)

    Returns:
        shape (4,)
    """
    raise NotImplementedError


def reorthonormalize(C: NDArray[np.float64]) -> NDArray[np.float64]:
    """Closest rotation matrix to C (via SVD).

    Args:
        C: shape (3, 3)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def drift_histories(
    omega_B: NDArray[np.float64],
    dt: float,
    T: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Return (orth_err, norm_err), numpy arrays of length round(T/dt) + 1.

    Args:
        omega_B: shape (3,)

    Returns:
        ((N,), (N,))
    """
    raise NotImplementedError
