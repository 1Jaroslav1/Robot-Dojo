import numpy as np


def cross(a, b):
    a = np.asarray(a, float)
    b = np.asarray(b, float)
    return np.array([a[1] * b[2] - a[2] * b[1],
                     a[2] * b[0] - a[0] * b[2],
                     a[0] * b[1] - a[1] * b[0]])


def angle(a, b):
    a = np.asarray(a, float)
    b = np.asarray(b, float)
    if np.linalg.norm(a) == 0 or np.linalg.norm(b) == 0:
        raise ValueError("angle is undefined for a zero vector")
    # atan2(|a x b|, a.b) is accurate for every angle; arccos loses digits near 0 and pi
    return float(np.arctan2(np.linalg.norm(cross(a, b)), a @ b))


def project(a, b):
    a = np.asarray(a, float)
    b = np.asarray(b, float)
    bb = b @ b
    if bb == 0:
        raise ValueError("cannot project onto the zero vector")
    return (a @ b) / bb * b


def triangle_area(p, q, r):
    p, q, r = (np.asarray(v, float) for v in (p, q, r))
    return 0.5 * float(np.linalg.norm(cross(q - p, r - p)))
