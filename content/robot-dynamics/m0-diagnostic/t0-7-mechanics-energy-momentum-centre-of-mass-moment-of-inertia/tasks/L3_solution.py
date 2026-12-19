import numpy as np


def bottom_speed(l, theta0, g=9.81):
    return float(np.sqrt(2.0 * g * l * (1.0 - np.cos(theta0))))


def bottom_tension(m, l, theta0, g=9.81):
    return float(m * g * (3.0 - 2.0 * np.cos(theta0)))


def _rhs(s, g, l):
    return np.array([s[1], -(g / l) * np.sin(s[0])])


def _rk4_step(s, dt, g, l):
    k1 = _rhs(s, g, l)
    k2 = _rhs(s + 0.5 * dt * k1, g, l)
    k3 = _rhs(s + 0.5 * dt * k2, g, l)
    k4 = _rhs(s + dt * k3, g, l)
    return s + dt / 6.0 * (k1 + 2 * k2 + 2 * k3 + k4)


def simulate_pendulum(l, theta0, g, dt, t_end):
    n = int(round(t_end / dt))
    S = np.empty((n + 1, 2))
    S[0] = (theta0, 0.0)
    for k in range(n):
        S[k + 1] = _rk4_step(S[k], dt, g, l)
    return np.arange(n + 1) * dt, S[:, 0], S[:, 1]


def measure_bottom(m, l, theta0, g=9.81, dt=1e-3):
    s = np.array([theta0, 0.0])
    for _ in range(10_000_000):
        s_new = _rk4_step(s, dt, g, l)
        if np.sign(s_new[0]) != np.sign(s[0]) or s_new[0] == 0.0:
            a = s[0] / (s[0] - s_new[0])           # fraction of the step to theta = 0
            omega = (1 - a) * s[1] + a * s_new[1]
            speed = abs(omega) * l
            return float(speed), float(m * g + m * l * omega ** 2)
        s = s_new
    raise RuntimeError("no zero crossing")


def double_pendulum_energy(state, m1, m2, l1, l2, g=9.81):
    t1, t2, w1, w2 = state
    T = 0.5 * (m1 + m2) * l1 ** 2 * w1 ** 2 + 0.5 * m2 * l2 ** 2 * w2 ** 2 \
        + m2 * l1 * l2 * w1 * w2 * np.cos(t1 - t2)
    V = -(m1 + m2) * g * l1 * np.cos(t1) - m2 * g * l2 * np.cos(t2)
    return float(T + V)
