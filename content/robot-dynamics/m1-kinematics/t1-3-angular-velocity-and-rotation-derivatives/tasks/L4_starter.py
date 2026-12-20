from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def rodrigues(omega: ArrayLike, dt: float) -> NDArray[np.float64]:
    """exp(skew(omega) * dt) via Rodrigues' formula.

    Args:
        omega: shape (3,)

    Returns:
        shape (3, 3)
    """
    w = np.asarray(omega, float)
    K = np.array([[0.0, -w[2], w[1]], [w[2], 0.0, -w[0]], [-w[1], w[0], 0.0]])
    # first-order placeholder: not a rotation, not exact
    return np.eye(3) + K * dt


def integrate_expmap(
    C0: NDArray[np.float64],
    omega_B: NDArray[np.float64],
    dt: float,
    n: int,
) -> NDArray[np.float64]:
    """Apply n steps C <- C @ rodrigues(omega_B, dt) starting from C0.

    Args:
        C0: shape (3, 3)
        omega_B: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError
