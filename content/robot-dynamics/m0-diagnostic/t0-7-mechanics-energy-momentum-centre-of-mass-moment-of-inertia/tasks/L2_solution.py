import numpy as np


def rod_inertia_midpoint(m, L, pivot, n):
    n = int(n)
    x = (np.arange(n) + 0.5) * (L / n)      # slice centres
    return float(np.sum((m / n) * (x - pivot) ** 2))


def rod_inertia_center(m, L):
    return m * L ** 2 / 12.0


def rod_inertia_end(m, L):
    return m * L ** 2 / 3.0


def parallel_axis(I_cm, m, d):
    return I_cm + m * d ** 2
