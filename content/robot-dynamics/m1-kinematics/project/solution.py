import numpy as np


def dh_transform(a, alpha, d, theta):
    ct, st = np.cos(theta), np.sin(theta)
    ca, sa = np.cos(alpha), np.sin(alpha)
    return np.array([
        [ct, -st * ca, st * sa, a * ct],
        [st, ct * ca, -ct * sa, a * st],
        [0.0, sa, ca, d],
        [0.0, 0.0, 0.0, 1.0],
    ])


def fk_all(table, q):
    frames = [np.eye(4)]
    for (a, alpha, d, offset), qi in zip(table, q):
        frames.append(frames[-1] @ dh_transform(a, alpha, d, qi + offset))
    return frames


def fk(table, q):
    return fk_all(table, q)[-1]


def rotation_error(C, C_ref):
    R = np.asarray(C_ref, float).T @ np.asarray(C, float)
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    return float(np.arctan2(np.linalg.norm(v), np.trace(R) - 1.0))


def pose_error(T, T_ref):
    T, T_ref = np.asarray(T, float), np.asarray(T_ref, float)
    return float(np.linalg.norm(T[:3, 3] - T_ref[:3, 3])), rotation_error(T[:3, :3], T_ref[:3, :3])
