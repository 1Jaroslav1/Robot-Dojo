import numpy as np


def clamp_joint_rates(qdot, qdot_max):
    m = np.asarray(qdot_max, float)
    return np.clip(np.asarray(qdot, float), -m, m)


def scale_joint_rates(qdot, qdot_max):
    # J (s qdot) = s (J qdot) for a scalar s > 0, so the end-effector velocity keeps its direction.
    qdot = np.asarray(qdot, float)
    ratio = np.max(np.abs(qdot) / np.asarray(qdot_max, float))
    return qdot / ratio if ratio > 1.0 else qdot.copy()


def task_direction_error(J, qdot_ref, qdot_new):
    a = np.asarray(J, float) @ np.asarray(qdot_ref, float)
    b = np.asarray(J, float) @ np.asarray(qdot_new, float)
    na, nb = np.linalg.norm(a), np.linalg.norm(b)
    if na < 1e-15 or nb < 1e-15:
        return 0.0
    return float(np.arccos(np.clip(a @ b / (na * nb), -1.0, 1.0)))
