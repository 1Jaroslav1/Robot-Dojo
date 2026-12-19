import numpy as np


def dh_transform(a, alpha, d, theta):
    ct, st = np.cos(theta), np.sin(theta)
    ca, sa = np.cos(alpha), np.sin(alpha)
    return np.array([
        [ct, -st * ca, st * sa, a * ct],
        [st, ct * ca, -ct * sa, a * st],
        [0.0, sa, ca, d],
        [0.0, 0.0, 0.0, 1.0],
    ])


def fk_dh(dh_table, q):
    T = np.eye(4)
    for (a, alpha, d, offset), qi in zip(dh_table, q):
        T = T @ dh_transform(a, alpha, d, qi + offset)
    return T
