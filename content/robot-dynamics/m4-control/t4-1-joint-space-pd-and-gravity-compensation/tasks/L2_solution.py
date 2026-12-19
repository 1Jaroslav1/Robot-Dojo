import numpy as np

G = 9.81
L1, L2 = 0.6, 0.4
M1, M2 = 2.0, 1.0


def gravity(q):
    c1 = np.cos(q[0]); c12 = np.cos(q[0] + q[1])
    return np.array([(M1 + M2) * G * L1 * c1 + M2 * G * L2 * c12, M2 * G * L2 * c12])


def pd_controller(q, dq, q_d, Kp, Kd, compensate):
    q = np.asarray(q, float); dq = np.asarray(dq, float)
    tau = Kp @ (np.asarray(q_d, float) - q) - Kd @ dq
    if compensate:
        tau = tau + gravity(q)
    return tau


def pd_offset(q_d, Kp):
    q_d = np.asarray(q_d, float)
    e = np.zeros(2)
    for _ in range(200):
        e = np.linalg.solve(Kp, gravity(q_d - e))
    return e
