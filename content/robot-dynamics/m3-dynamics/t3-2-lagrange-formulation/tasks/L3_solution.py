import numpy as np

# T = 1/2 (mc + mp) xd^2 + mp l cos(th) xd thd + 1/2 mp l^2 thd^2,  U = -mp g l cos(th)
# M = [[mc + mp, mp l c], [mp l c, mp l^2]],  b = [-mp l s thd^2, 0],  g = [0, mp g l s]


def cartpole_M(q, mc, mp, l):
    c = np.cos(q[1])
    return np.array([[mc + mp, mp * l * c], [mp * l * c, mp * l * l]])


def cartpole_b(q, qd, mc, mp, l):
    return np.array([-mp * l * np.sin(q[1]) * qd[1] ** 2, 0.0])


def cartpole_g(q, mc, mp, l, g=9.81):
    return np.array([0.0, mp * g * l * np.sin(q[1])])


def _f(x, F, mc, mp, l):
    q, qd = x[:2], x[2:]
    qdd = np.linalg.solve(cartpole_M(q, mc, mp, l),
                          np.array([F, 0.0]) - cartpole_b(q, qd, mc, mp, l) - cartpole_g(q, mc, mp, l))
    return np.concatenate([qd, qdd])


def simulate_cartpole(q0, qd0, F, dt, n_steps, mc, mp, l):
    x = np.concatenate([np.asarray(q0, float), np.asarray(qd0, float)])
    X = np.zeros((n_steps + 1, 4)); X[0] = x
    for k in range(n_steps):
        k1 = _f(x, F, mc, mp, l); k2 = _f(x + dt / 2 * k1, F, mc, mp, l)
        k3 = _f(x + dt / 2 * k2, F, mc, mp, l); k4 = _f(x + dt * k3, F, mc, mp, l)
        x = x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        X[k + 1] = x
    return X[:, :2], X[:, 2:]
