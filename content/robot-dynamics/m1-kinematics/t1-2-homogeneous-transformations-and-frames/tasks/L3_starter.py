from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def cam_from_world(
    T_world_base: NDArray[np.float64],
    T_base_tool: NDArray[np.float64],
    T_tool_cam: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Return T_cam_world (4x4).

    Args:
        T_world_base: shape (4, 4)
        T_base_tool: shape (4, 4)
        T_tool_cam: shape (4, 4)

    Returns:
        shape (4, 4)
    """
    raise NotImplementedError


def point_in_camera(
    T_world_base: NDArray[np.float64],
    T_base_tool: NDArray[np.float64],
    T_tool_cam: NDArray[np.float64],
    p_world: ArrayLike,
) -> NDArray[np.float64]:
    """Return p_world expressed in camera coordinates (3-vector).

    Args:
        T_world_base: shape (4, 4)
        T_base_tool: shape (4, 4)
        T_tool_cam: shape (4, 4)
        p_world: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError
