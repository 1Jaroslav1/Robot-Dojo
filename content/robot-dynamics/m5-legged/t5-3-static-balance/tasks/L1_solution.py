import numpy as np

def stability_margin(com, tri):
    """Signed distance (m) from the CoM projection to the nearest edge (positive inside)."""
    c = np.asarray(com, float)[:2]
    P = np.asarray(tri, float)[:, :2]
    d = []
    for i in range(3):
        a, b, opp = P[i], P[(i + 1) % 3], P[(i + 2) % 3]
        e = b - a
        n = np.array([-e[1], e[0]]) / np.linalg.norm(e)
        if n @ (opp - a) < 0:
            n = -n
        d.append(n @ (c - a))
    return float(min(d))


def com_in_triangle(com, tri):
    """True when the CoM projection is inside the triangle or on its border."""
    return stability_margin(com, tri) >= -1e-12
