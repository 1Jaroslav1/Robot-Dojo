import numpy as np


def quat_mul(a, b):
    w1, x1, y1, z1 = a
    w2, x2, y2, z2 = b
    return np.array([w1*w2 - x1*x2 - y1*y2 - z1*z2,
                     w1*x2 + x1*w2 + y1*z2 - z1*y2,
                     w1*y2 - x1*z2 + y1*w2 + z1*x2,
                     w1*z2 + x1*y2 - y1*x2 + z1*w2])


def quat_to_rot(q):
    w, x, y, z = q
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                     [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                     [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])


def _alloc(L, c):
    d = L / np.sqrt(2.0)
    return np.array([[1, 1, 1, 1], [-d, d, d, -d], [-d, -d, d, d], [-c, c, -c, c]], float)


def step(state, f, params, dt):
    m, g = params["m"], params["g"]
    J = np.asarray(params["J"], float)
    Jinv = np.linalg.inv(J)
    wr = _alloc(params["L"], params["c"]) @ np.asarray(f, float)
    T, tau = wr[0], wr[1:]

    def deriv(s):
        v, q, w = s[3:6], s[6:10], s[10:13]
        acc = T / m * quat_to_rot(q / np.linalg.norm(q))[:, 2] - np.array([0, 0, g])
        qd = 0.5 * quat_mul(q, np.array([0.0, *w]))
        wd = Jinv @ (tau - np.cross(w, J @ w))
        return np.concatenate([v, acc, qd, wd])

    s = np.asarray(state, float)
    k1 = deriv(s)
    k2 = deriv(s + 0.5 * dt * k1)
    k3 = deriv(s + 0.5 * dt * k2)
    k4 = deriv(s + dt * k3)
    n = s + dt / 6.0 * (k1 + 2 * k2 + 2 * k3 + k4)
    n[6:10] /= np.linalg.norm(n[6:10])
    return n
