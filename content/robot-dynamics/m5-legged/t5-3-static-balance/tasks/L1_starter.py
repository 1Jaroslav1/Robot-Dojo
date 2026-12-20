from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike

def stability_margin(com: ArrayLike, tri: ArrayLike) -> float:
    """Signed distance (m) from the CoM projection to the nearest edge (positive inside).

    Args:
        com: shape (2,)
        tri: shape (3, N), where N can be any size
    """
    # TODO: for each edge, signed distance of the CoM to the edge line, with the sign chosen
    #       so that the opposite vertex is on the positive side; return the minimum
    raise NotImplementedError("stability_margin")


def com_in_triangle(com: ArrayLike, tri: ArrayLike) -> bool:
    """True when the CoM projection is inside the triangle or on its border.

    Args:
        com: shape (N,), where N can be any size
        tri: shape (3, N), where N can be any size
    """
    # TODO
    raise NotImplementedError("com_in_triangle")
