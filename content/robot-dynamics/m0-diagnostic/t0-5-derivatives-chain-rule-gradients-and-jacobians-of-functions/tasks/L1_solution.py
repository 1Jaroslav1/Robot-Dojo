import numpy as np


def d_cos2_dt(q, qd):
    """d/dt [cos(q(t))**2] given q and its time derivative qd (q-dot)."""
    return -2.0 * np.cos(q) * np.sin(q) * qd


def d_sin_sum_dt(q1, q2, qd1, qd2):
    """d/dt [sin(q1(t) + q2(t))]."""
    return np.cos(q1 + q2) * (qd1 + qd2)


def dd_sin_dt2(q, qd, qdd):
    """Second time derivative d^2/dt^2 [sin(q(t))]."""
    # d/dt [cos(q) qd] = -sin(q) qd * qd + cos(q) qdd  (product rule + chain rule)
    return -np.sin(q) * qd**2 + np.cos(q) * qdd


def grad_f(x, y):
    """Gradient (df/dx, df/dy) of f(x, y) = x**2 * y + sin(y), as a numpy array."""
    return np.array([2.0 * x * y, x**2 + np.cos(y)])
