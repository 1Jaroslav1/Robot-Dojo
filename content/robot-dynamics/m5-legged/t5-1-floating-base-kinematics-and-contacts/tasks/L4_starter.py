from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

def quat_to_rot(qt):
    """Rotation matrix C (body -> world) of a unit Hamilton quaternion (w, x, y, z)."""
    w, x, y, z = np.asarray(qt, float) / np.linalg.norm(qt)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])

def Rx(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])

def Ry(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

def skew(v):
    return np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])


def foot_positions_3d(q: NDArray[np.float64], model: dict) -> NDArray[np.float64]:
    """(4, 3) world foot positions.

    Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (4, 3)
    """
    # TODO
    raise NotImplementedError("foot_positions_3d")


def contact_jacobian_3d(q: NDArray[np.float64], model: dict) -> NDArray[np.float64]:
    """(12, 18) stacked contact Jacobian (base v, base omega in world frame, then 12 joints).

    Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError("contact_jacobian_3d")


def joint_rates_for_base_twist(
    q: NDArray[np.float64],
    model: dict,
    twist: NDArray[np.float64],
) -> NDArray[np.float64]:
    """u (18,) with u[:6] = twist and J_c u = 0.

    Args:
        q: shape (N,), where N can be any size
        twist: shape (6,)

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError("joint_rates_for_base_twist")
