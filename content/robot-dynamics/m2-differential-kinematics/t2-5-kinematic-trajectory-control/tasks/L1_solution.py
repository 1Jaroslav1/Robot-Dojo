import numpy as np


def quat_multiply(a, b):
    w1, x1, y1, z1 = a
    w2, x2, y2, z2 = b
    return np.array([w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2,
                     w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
                     w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
                     w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2])


def quat_conjugate(q):
    return np.array([q[0], -q[1], -q[2], -q[3]], dtype=float)


def quat_error(q_d, q):
    e = quat_multiply(q_d, quat_conjugate(q))
    if e[0] < 0:
        e = -e
    v = e[1:]
    nv = np.linalg.norm(v)
    if nv < 1e-12:
        return 2.0 * v
    return 2.0 * np.arctan2(nv, e[0]) * v / nv
