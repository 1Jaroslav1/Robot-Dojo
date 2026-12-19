import numpy as np


def _cross(a, b):
    return np.array([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]])


def point_line_distance(p, a, d):
    p, a, d = (np.asarray(v, float) for v in (p, a, d))
    nd = np.linalg.norm(d)
    if nd == 0:
        raise ValueError("direction must be non-zero")
    return float(np.linalg.norm(_cross(p - a, d)) / nd)


def _foot(p, a, d):
    return a + ((p - a) @ d) / (d @ d) * d


def line_line_closest(a1, d1, a2, d2, tol=1e-12):
    a1, d1, a2, d2 = (np.asarray(v, float) for v in (a1, d1, a2, d2))
    n1, n2 = np.linalg.norm(d1), np.linalg.norm(d2)
    if n1 == 0 or n2 == 0:
        raise ValueError("directions must be non-zero")
    n = _cross(d1, d2)
    nn = np.linalg.norm(n)
    if nn <= tol * n1 * n2:
        p1 = a1
        p2 = _foot(a1, a2, d2)
        return float(np.linalg.norm(p1 - p2)), p1, p2
    w = a2 - a1
    # p1 - p2 must be parallel to n: s d1 - t d2 = w - (w.n / n.n) n; solve with cross products
    s = (_cross(w, d2) @ n) / (nn * nn)
    t = (_cross(w, d1) @ n) / (nn * nn)
    p1 = a1 + s * d1
    p2 = a2 + t * d2
    return float(abs(w @ n) / nn), p1, p2
