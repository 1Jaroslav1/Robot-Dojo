import numpy as np


def oscillator_rhs(zeta, omega):
    """Return f(t, s) for x_dd + 2 zeta omega x_d + omega^2 x = 0 with state s = (x, v)."""
    def f(t, s):
        x, v = s
        return np.array([v, -2.0 * zeta * omega * v - omega**2 * x])
    return f


def euler(f, s0, t_end, n):
    dt = t_end / n
    s = np.zeros((n + 1, len(s0)))
    s[0] = s0
    for k in range(n):
        s[k + 1] = s[k] + dt * np.asarray(f(k * dt, s[k]))
    return s


def rk4(f, s0, t_end, n):
    dt = t_end / n
    s = np.zeros((n + 1, len(s0)))
    s[0] = s0
    for k in range(n):
        t, x = k * dt, s[k]
        k1 = np.asarray(f(t, x))
        k2 = np.asarray(f(t + dt / 2, x + dt / 2 * k1))
        k3 = np.asarray(f(t + dt / 2, x + dt / 2 * k2))
        k4 = np.asarray(f(t + dt, x + dt * k3))
        s[k + 1] = x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return s


def analytic(zeta, omega, x0, v0, t):
    t = np.asarray(t, dtype=float)
    if np.isclose(zeta, 1.0, rtol=0, atol=1e-12):
        return (x0 + (v0 + omega * x0) * t) * np.exp(-omega * t)
    if zeta < 1.0:
        wd = omega * np.sqrt(1.0 - zeta**2)
        return np.exp(-zeta * omega * t) * (x0 * np.cos(wd * t) + (v0 + zeta * omega * x0) / wd * np.sin(wd * t))
    r = omega * np.sqrt(zeta**2 - 1.0)
    r1, r2 = -zeta * omega + r, -zeta * omega - r
    c1 = (v0 - r2 * x0) / (r1 - r2)
    c2 = x0 - c1
    return c1 * np.exp(r1 * t) + c2 * np.exp(r2 * t)
