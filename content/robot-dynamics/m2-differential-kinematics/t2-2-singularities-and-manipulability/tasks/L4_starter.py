from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def path_points(center: ArrayLike, length: float, n: int = 41) -> NDArray[np.float64]:
    """Args:
        center: shape (2,)

    Returns:
        shape (N, 2), where N can be any size
    """
    # TODO
    raise NotImplementedError


def min_manipulability(
    center: ArrayLike,
    length: float,
    l1: float,
    l2: float,
    n: int = 41,
) -> float:
    """Args:
        center: shape (2,)
    """
    # TODO: IK gives cos q2 from the distance to the base; w = l1 l2 |sin q2|
    raise NotImplementedError


def best_center(length: float, l1: float, l2: float) -> tuple[float, float]:
    # TODO: search over centres
    raise NotImplementedError
