import numpy as np


def quat_mul(p, q):
    """Hamilton product p (x) q, quaternions as (w, x, y, z)."""
    raise NotImplementedError


def slerp(q0, q1, t):
    """Shortest-path SLERP between unit quaternions q0 and q1, t in [0, 1]."""
    # naive placeholder: linear interpolation, not on the sphere
    return (1 - t) * np.asarray(q0, float) + t * np.asarray(q1, float)


def max_path_deviation(chi0, chi1, n=50):
    """Largest angle (rad) between the Euler-lerp path and the SLERP path."""
    raise NotImplementedError
