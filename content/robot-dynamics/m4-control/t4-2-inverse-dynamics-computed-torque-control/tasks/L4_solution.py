import numpy as np

G = 9.81
L1, L2 = 0.6, 0.4


def regressor(q, dq, dq_r, ddq_r):
    c2, s2 = np.cos(q[1]), np.sin(q[1])
    c1, c12 = np.cos(q[0]), np.cos(q[0] + q[1])
    Mu = np.array([[L1 ** 2 + L2 ** 2 + 2 * L1 * L2 * c2, L2 ** 2 + L1 * L2 * c2],
                   [L2 ** 2 + L1 * L2 * c2, L2 ** 2]])
    h = L1 * L2 * s2
    Cu = np.array([[-h * dq[1], -h * (dq[0] + dq[1])], [h * dq[0], 0.0]])
    gu = G * np.array([L1 * c1 + L2 * c12, L2 * c12])
    return Mu @ ddq_r + Cu @ dq_r + gu


class SlotineLi:
    def __init__(self, model, Lam, KD, gamma, a0=0.0):
        self.model, self.Lam, self.KD, self.gamma = model, Lam, KD, gamma
        self.a_hat = a0

    def torque(self, q, dq, q_d, dq_d, ddq_d, dt):
        q = np.asarray(q, float); dq = np.asarray(dq, float)
        e = q - q_d
        dq_r = dq_d - self.Lam @ e
        ddq_r = ddq_d - self.Lam @ (dq - dq_d)
        s = dq - dq_r
        Y = regressor(q, dq, dq_r, ddq_r)
        m = self.model
        tau = m["M"](q) @ ddq_r + m["C"](q, dq) @ dq_r + m["g"](q) + Y * self.a_hat - self.KD @ s
        self.a_hat = self.a_hat - dt * self.gamma * (Y @ s)
        return tau
