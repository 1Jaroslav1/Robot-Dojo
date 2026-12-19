import numpy as np

def swing_foot(p0, p1, h, T, t):
    """(position (2,), velocity (2,)) of the swing foot at time t."""
    p0 = np.asarray(p0, float); p1 = np.asarray(p1, float)
    if t <= 0:
        return p0.copy(), np.zeros(2)
    if t >= T:
        return p1.copy(), np.zeros(2)
    s = t / T
    sig, dsig = 3 * s ** 2 - 2 * s ** 3, (6 * s - 6 * s ** 2) / T
    bump = 64 * h * s ** 3 * (1 - s) ** 3
    dbump = 64 * h * (3 * s ** 2 * (1 - s) ** 3 - 3 * s ** 3 * (1 - s) ** 2) / T
    p = p0 + (p1 - p0) * sig + np.array([0.0, bump])
    v = (p1 - p0) * dsig + np.array([0.0, dbump])
    return p, v
