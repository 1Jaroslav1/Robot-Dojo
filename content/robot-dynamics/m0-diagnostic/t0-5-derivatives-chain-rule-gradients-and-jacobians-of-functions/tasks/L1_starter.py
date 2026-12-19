import numpy as np


def d_cos2_dt(q, qd):
    """d/dt [cos(q(t))**2] given q and its time derivative qd (q-dot)."""
    raise NotImplementedError


def d_sin_sum_dt(q1, q2, qd1, qd2):
    """d/dt [sin(q1(t) + q2(t))]."""
    raise NotImplementedError


def dd_sin_dt2(q, qd, qdd):
    """Second time derivative d^2/dt^2 [sin(q(t))]."""
    raise NotImplementedError


def grad_f(x, y):
    """Gradient (df/dx, df/dy) of f(x, y) = x**2 * y + sin(y), as a numpy array."""
    raise NotImplementedError
