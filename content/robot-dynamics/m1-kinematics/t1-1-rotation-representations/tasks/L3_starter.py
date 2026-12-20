from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def quat_mul(p: ArrayLike, q: ArrayLike) -> NDArray[np.float64]:
    """Hamilton product p (x) q, quaternions as (w, x, y, z).

    Args:
        p: shape (4,)
        q: shape (4,)

    Returns:
        shape (4,)
    """
    raise NotImplementedError


def slerp(q0: NDArray[np.float64], q1: NDArray[np.float64], t: float) -> NDArray[np.float64]:
    """Shortest-path SLERP between unit quaternions q0 and q1, t in [0, 1].

    Args:
        q0: shape (4,)
        q1: shape (4,)

    Returns:
        shape (4,)
    """
    # naive placeholder: linear interpolation, not on the sphere
    return (1 - t) * np.asarray(q0, float) + t * np.asarray(q1, float)


def max_path_deviation(chi0: ArrayLike, chi1: ArrayLike, n: int = 50) -> float:
    """Largest angle (rad) between the Euler-lerp path and the SLERP path.

    Args:
        chi0: shape (3,)
        chi1: shape (3,)
    """
    raise NotImplementedError
