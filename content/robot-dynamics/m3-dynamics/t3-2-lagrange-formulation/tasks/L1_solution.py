import numpy as np

# L = 1/2 m l^2 qd^2 + m g l cos q
# d/dt(dL/dqd) - dL/dq = m l^2 qdd + m g l sin q = tau


def pendulum_qdd(q, qd, tau, m, l, g=9.81):
    return (tau - m * g * l * np.sin(q)) / (m * l * l)


def pendulum_tau(q, qdd, m, l, g=9.81):
    return m * l * l * qdd + m * g * l * np.sin(q)


def pendulum_energy(q, qd, m, l, g=9.81):
    return 0.5 * m * l * l * qd * qd - m * g * l * np.cos(q)
