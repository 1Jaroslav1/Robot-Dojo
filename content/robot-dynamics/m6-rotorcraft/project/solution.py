import numpy as np


def _alloc_inv(L, c):
    d = L / np.sqrt(2.0)
    A = np.array([[1, 1, 1, 1], [-d, d, d, -d], [-d, -d, d, d], [-c, c, -c, c]], float)
    return np.linalg.inv(A)


def _quat_to_rot(q):
    w, x, y, z = q
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                     [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                     [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])


def _vee(S):
    return np.array([S[2, 1], S[0, 2], S[1, 0]])


class RacingController:
    """Moving-carrot reference + PID position loop + geometric SO(3) attitude loop."""

    def __init__(self, params, gates):
        self.p = params
        self.gates = np.asarray(gates, float)
        self.m, self.g = params["m"], params["g"]
        self.J = np.asarray(params["J"], float)
        self.Ainv = _alloc_inv(params["L"], params["c"])
        self.kp, self.kd, self.ki = 8.0, 5.0, 4.0
        self.kR, self.kW = 1.2, 0.18
        self.v_ref = 1.6          # carrot speed (m/s)
        self.i = 0                # active gate
        self.ref = None
        self.integ = np.zeros(3)

    def update(self, t, state, dt):
        s = np.asarray(state, float)
        p, v, q, w = s[0:3], s[3:6], s[6:10], s[10:13]
        if self.ref is None:
            self.ref = p.copy()
        goal = self.gates[self.i]
        # move the carrot toward the active gate
        d = goal - self.ref
        dist = np.linalg.norm(d)
        step = self.v_ref * dt
        if dist > step:
            v_ff = d / dist * self.v_ref
            self.ref = self.ref + v_ff * dt
        else:
            self.ref = goal.copy(); v_ff = np.zeros(3)
            if np.linalg.norm(goal - p) < 0.06 and self.i < len(self.gates) - 1:
                self.i += 1
        e = self.ref - p
        if np.linalg.norm(e) < 0.4:
            self.integ = np.clip(self.integ + e * dt, -0.6, 0.6)
        a = self.kp * e + self.kd * (v_ff - v) + self.ki * self.integ
        a = np.clip(a, -6.0, 6.0)
        f = a + np.array([0.0, 0.0, self.g])
        b3 = f / np.linalg.norm(f)
        b1c = np.array([1.0, 0.0, 0.0])
        b2 = np.cross(b3, b1c); b2 /= np.linalg.norm(b2)
        Rd = np.column_stack([np.cross(b2, b3), b2, b3])
        R = _quat_to_rot(q)
        T = self.m * f @ R[:, 2]
        eR = 0.5 * _vee(Rd.T @ R - R.T @ Rd)
        tau = -self.kR * eR - self.kW * w + np.cross(w, self.J @ w)
        return self.Ainv @ np.r_[T, tau]
