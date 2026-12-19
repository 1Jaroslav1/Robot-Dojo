import numpy as np


def cam_from_world(T_world_base, T_base_tool, T_tool_cam):
    """Return T_cam_world (4x4)."""
    raise NotImplementedError


def point_in_camera(T_world_base, T_base_tool, T_tool_cam, p_world):
    """Return p_world expressed in camera coordinates (3-vector)."""
    raise NotImplementedError
