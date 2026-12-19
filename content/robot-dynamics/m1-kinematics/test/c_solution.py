import numpy as np


def _rz(t):
    T = np.eye(4)
    T[:2, :2] = [[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]
    return T


def _ry(t):
    T = np.eye(4)
    T[0, 0], T[0, 2], T[2, 0], T[2, 2] = np.cos(t), np.sin(t), -np.sin(t), np.cos(t)
    return T


def _tr(x, y, z):
    T = np.eye(4)
    T[:3, 3] = [x, y, z]
    return T


def fk_spatial_3r(q):
    q1, q2, q3 = q
    return _rz(q1) @ _tr(0, 0, 0.4) @ _ry(q2) @ _tr(0.5, 0.1, 0) @ _ry(q3) @ _tr(0.3, 0, 0)
