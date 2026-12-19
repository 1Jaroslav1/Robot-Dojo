import numpy as np

G = 9.81


def mass_matrix(q, p):
    c2 = np.cos(q[1])
    m1, m2, l1, lc1, lc2, I1, I2 = (p[k] for k in ("m1", "m2", "l1", "lc1", "lc2", "I1", "I2"))
    m11 = I1 + I2 + m1 * lc1**2 + m2 * (l1**2 + lc2**2 + 2 * l1 * lc2 * c2)
    m12 = I2 + m2 * (lc2**2 + l1 * lc2 * c2)
    m22 = I2 + m2 * lc2**2
    return np.array([[m11, m12], [m12, m22]])


def coriolis_centrifugal(q, dq, p):
    h = p["m2"] * p["l1"] * p["lc2"] * np.sin(q[1])
    return np.array([-h * (2 * dq[0] * dq[1] + dq[1] ** 2), h * dq[0] ** 2])


def gravity(q, p):
    c1, c12 = np.cos(q[0]), np.cos(q[0] + q[1])
    g2 = p["m2"] * p["lc2"] * G * c12
    return np.array([(p["m1"] * p["lc1"] + p["m2"] * p["l1"]) * G * c1 + g2, g2])
