import numpy as np


def box_inertia(m, a, b, c):
    return m / 12.0 * np.diag([b * b + c * c, a * a + c * c, a * a + b * b])


def cylinder_inertia(m, r, h):
    side = m * (3 * r * r + h * h) / 12.0
    return np.diag([side, side, 0.5 * m * r * r])


def _steiner(I, m, d):
    d = np.asarray(d, dtype=float)
    return I + m * (d @ d * np.eye(3) - np.outer(d, d))


def composite(parts):
    ms = np.array([float(p["m"]) for p in parts])
    ps = np.array([np.asarray(p["p"], float) for p in parts])
    m = ms.sum()
    com = ms @ ps / m
    I = np.zeros((3, 3))
    for p, mi, pi in zip(parts, ms, ps):
        C = np.asarray(p.get("C", np.eye(3)), float)
        Ii = C @ np.asarray(p.get("I", np.zeros((3, 3))), float) @ C.T   # rotate into body axes
        I += _steiner(Ii, mi, pi - com)                                    # shift to the composite CoM
    return m, com, 0.5 * (I + I.T)


def principal(I):
    w, V = np.linalg.eigh(np.asarray(I, float))
    if np.linalg.det(V) < 0:
        V[:, 2] = -V[:, 2]
    return w, V


def inertia_about(I_com, m, com, point):
    return _steiner(np.asarray(I_com, float), m, np.asarray(point, float) - np.asarray(com, float))


def kinetic_energy(m, I_com, v_com, omega):
    v, w = np.asarray(v_com, float), np.asarray(omega, float)
    return 0.5 * m * v @ v + 0.5 * w @ np.asarray(I_com, float) @ w
