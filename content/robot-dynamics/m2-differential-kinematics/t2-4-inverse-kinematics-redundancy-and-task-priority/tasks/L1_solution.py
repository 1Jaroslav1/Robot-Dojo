import numpy as np


def _wrap(a):
    a = (a + np.pi) % (2 * np.pi) - np.pi
    return np.pi if a == -np.pi else a


def ik_2r(p, l1, l2):
    x, y = p
    c2 = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2)
    if c2 > 1 + 1e-12 or c2 < -1 - 1e-12:
        return []
    c2 = min(1.0, max(-1.0, c2))
    sols = []
    for q2 in (np.arccos(c2), -np.arccos(c2)):
        q1 = np.arctan2(y, x) - np.arctan2(l2 * np.sin(q2), l1 + l2 * np.cos(q2))
        sols.append((_wrap(q1), _wrap(q2) if q2 != 0 else 0.0))
    return sols
