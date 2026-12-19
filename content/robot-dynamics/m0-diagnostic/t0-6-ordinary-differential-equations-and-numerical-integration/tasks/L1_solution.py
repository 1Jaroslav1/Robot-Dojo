import numpy as np


def solve_linear(a, x0, t):
    """Exact solution x(t) of x_dot = a x with x(0) = x0 (t may be an array)."""
    return x0 * np.exp(a * np.asarray(t, dtype=float))


def time_to_fraction(a, frac):
    """Time at which x(t) = frac * x0 for x_dot = a x (a < 0, 0 < frac < 1)."""
    return np.log(frac) / a


def euler_linear(a, x0, t_end, n):
    """Explicit Euler with n equal steps from t = 0 to t_end; return x_n."""
    dt = t_end / n
    x = float(x0)
    for _ in range(n):
        x = x + dt * a * x
    return x
