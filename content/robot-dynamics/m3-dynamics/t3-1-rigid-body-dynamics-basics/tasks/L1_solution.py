import numpy as np


def rod_end(m, L):
    # integral_0^L x^2 (m/L) dx = m L^2 / 3
    return m * L * L / 3.0


def box_com(m, a, b, c):
    return np.diag([m * (b * b + c * c) / 12.0,
                    m * (a * a + c * c) / 12.0,
                    m * (a * a + b * b) / 12.0])


def cylinder_com(m, r, h):
    side = m * (3.0 * r * r + h * h) / 12.0
    return np.diag([side, side, 0.5 * m * r * r])
