import numpy as np


def _inv(T):
    C, r = T[:3, :3], T[:3, 3]
    out = np.eye(4)
    out[:3, :3] = C.T
    out[:3, 3] = -C.T @ r
    return out


def cam_from_world(T_world_base, T_base_tool, T_tool_cam):
    T_world_cam = np.asarray(T_world_base, float) @ np.asarray(T_base_tool, float) @ np.asarray(T_tool_cam, float)
    return _inv(T_world_cam)


def point_in_camera(T_world_base, T_base_tool, T_tool_cam, p_world):
    T = cam_from_world(T_world_base, T_base_tool, T_tool_cam)
    return T[:3, :3] @ np.asarray(p_world, float) + T[:3, 3]
