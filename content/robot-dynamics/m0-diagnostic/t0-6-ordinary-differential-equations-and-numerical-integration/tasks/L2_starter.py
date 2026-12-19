import numpy as np


def oscillator_rhs(zeta, omega):
    """Return f(t, s) for x_dd + 2 zeta omega x_d + omega^2 x = 0 with state s = (x, v)."""
    raise NotImplementedError


def euler(f, s0, t_end, n):
    """Explicit Euler, n equal steps from t = 0. Returns the trajectory, shape (n + 1, len(s0))."""
    raise NotImplementedError


def rk4(f, s0, t_end, n):
    """Classic RK4, n equal steps from t = 0. Returns the trajectory, shape (n + 1, len(s0))."""
    raise NotImplementedError


def analytic(zeta, omega, x0, v0, t):
    """Exact x(t) for zeta < 1, zeta == 1 and zeta > 1 (t may be an array)."""
    raise NotImplementedError
