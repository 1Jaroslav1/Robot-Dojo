import numpy as np


def integrate(f, x0, t, method="rk4"):
    """Integrate x_dot = f(t, x) over the time grid t (1-D, increasing, possibly non-uniform).
    method "euler" or "rk4"; returns an array of shape (len(t), len(x0)) with x0 in row 0.
    Any other method raises ValueError."""
    raise NotImplementedError
