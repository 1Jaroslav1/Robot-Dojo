import numpy as np


def energy(q, qd, l=1.0, g=9.81):
    return 0.5 * l * l * np.asarray(qd) ** 2 - g * l * np.cos(q)


def _acc(q, l, g):
    return -g / l * np.sin(q)


def step(method, q, qd, dt, l=1.0, g=9.81):
    if method == "euler":
        return q + dt * qd, qd + dt * _acc(q, l, g)
    if method == "symplectic":
        qd1 = qd + dt * _acc(q, l, g)
        return q + dt * qd1, qd1
    if method == "rk4":
        k1q, k1v = qd, _acc(q, l, g)
        k2q, k2v = qd + dt / 2 * k1v, _acc(q + dt / 2 * k1q, l, g)
        k3q, k3v = qd + dt / 2 * k2v, _acc(q + dt / 2 * k2q, l, g)
        k4q, k4v = qd + dt * k3v, _acc(q + dt * k3q, l, g)
        return (q + dt / 6 * (k1q + 2 * k2q + 2 * k3q + k4q),
                qd + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v))
    raise ValueError(method)


def simulate(method, q0, qd0, dt, n_steps, l=1.0, g=9.81):
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    Q[0], QD[0] = q0, qd0
    for k in range(n_steps):
        Q[k + 1], QD[k + 1] = step(method, Q[k], QD[k], dt, l, g)
    return Q, QD
