import numpy as np


def pendulum_rhs(t, s, m, l, g, c):
    theta, omega = s[0], s[1]
    alpha = -(g / l) * np.sin(theta) - c * omega / (m * l * l)
    return np.array([omega, alpha, c * omega * omega])


def rk4(f, s0, t_end, n):
    h = t_end / n
    s = np.asarray(s0, dtype=float)
    for k in range(n):
        t = k * h
        k1 = f(t, s)
        k2 = f(t + h / 2, s + h / 2 * k1)
        k3 = f(t + h / 2, s + h / 2 * k2)
        k4 = f(t + h, s + h * k3)
        s = s + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return s


def energy(theta, omega, m, l, g):
    return 0.5 * m * l * l * omega**2 + m * g * l * (1.0 - np.cos(theta))


def energy_rate(s, m, l, g, c):
    theta, omega = s[0], s[1]
    omega_dot = pendulum_rhs(0.0, s, m, l, g, c)[1]
    return m * g * l * np.sin(theta) * omega + m * l * l * omega * omega_dot


def energy_at(t_end, n, theta0, omega0, m, l, g, c):
    f = lambda t, s: pendulum_rhs(t, s, m, l, g, c)
    s = rk4(f, np.array([theta0, omega0, 0.0]), t_end, n)
    return float(energy(s[0], s[1], m, l, g))


def observed_order(t_end, n, theta0, omega0, m, l, g, c):
    E1, E2, E4 = (energy_at(t_end, k, theta0, omega0, m, l, g, c) for k in (n, 2 * n, 4 * n))
    return float(np.log2(abs(E1 - E2) / abs(E2 - E4)))
