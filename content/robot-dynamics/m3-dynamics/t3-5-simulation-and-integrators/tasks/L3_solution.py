import numpy as np


def friction_torque(qd, viscous, coulomb, eps=0.01):
    return -viscous * qd - coulomb * np.tanh(qd / eps)


def limit_torque(q, qd, q_min, q_max, k, c):
    if q > q_max:
        return -k * (q - q_max) - c * qd
    if q < q_min:
        return -k * (q - q_min) - c * qd
    return 0.0


def simulate(q0, qd0, dt, n_steps, p):
    m, l, g = p["m"], p["l"], 9.81
    Q = np.zeros(n_steps + 1); QD = np.zeros(n_steps + 1)
    q, qd = float(q0), float(qd0); Q[0], QD[0] = q, qd
    for k in range(n_steps):
        tau = (friction_torque(qd, p["viscous"], p["coulomb"])
               + limit_torque(q, qd, p["q_min"], p["q_max"], p["k"], p["c"]))
        qdd = (tau - m * g * l * np.sin(q)) / (m * l * l)
        qd = qd + dt * qdd
        q = q + dt * qd
        Q[k + 1], QD[k + 1] = q, qd
    return Q, QD
