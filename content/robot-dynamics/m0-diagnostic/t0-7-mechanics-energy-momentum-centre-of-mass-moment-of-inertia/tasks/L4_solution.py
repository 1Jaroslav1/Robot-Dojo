import numpy as np


def box_inertia(m, a, b, c):
    return m / 12.0 * np.diag([b * b + c * c, a * a + c * c, a * a + b * b])


def cylinder_inertia(m, r, h):
    ix = m * (3 * r * r + h * h) / 12.0
    return np.diag([ix, ix, 0.5 * m * r * r])


def rotate_inertia(I, C):
    C = np.asarray(C, dtype=float)
    return C @ np.asarray(I, dtype=float) @ C.T


def parallel_axis_3d(I_c, m, d):
    d = np.asarray(d, dtype=float)
    return np.asarray(I_c, dtype=float) + m * ((d @ d) * np.eye(3) - np.outer(d, d))


def composite_inertia(parts):
    ms = np.array([pt["m"] for pt in parts], dtype=float)
    ps = np.array([pt["p"] for pt in parts], dtype=float)
    M = ms.sum()
    com = ms @ ps / M
    I = np.zeros((3, 3))
    for pt, m, p in zip(parts, ms, ps):
        I += parallel_axis_3d(rotate_inertia(pt["I"], pt["C"]), m, p - com)
    return float(M), com, I


def mc_inertia_box(m, dims, C, p, n, rng):
    u = (rng.random((n, 3)) - 0.5) * np.asarray(dims, dtype=float)
    x = np.asarray(p, dtype=float) + u @ np.asarray(C, dtype=float).T
    r2 = np.einsum("ij,ij->i", x, x)
    return (m / n) * (r2.sum() * np.eye(3) - x.T @ x)
