import numpy as np

G = 9.81
L1, L2 = 0.5, 0.5
M1, M2 = 1.5, 1.0
TAU_MAX = 40.0

_KP = np.diag([150.0, 60.0])
_KD = np.diag([35.0, 12.0])


def gravity(q):
    c1 = np.cos(q[0]); c12 = np.cos(q[0] + q[1])
    return np.array([(M1 + M2) * G * L1 * c1 + M2 * G * L2 * c12, M2 * G * L2 * c12])


def controller(q, dq, q_d):
    q = np.asarray(q, float)
    return _KP @ (np.asarray(q_d, float) - q) - _KD @ np.asarray(dq, float) + gravity(q)
