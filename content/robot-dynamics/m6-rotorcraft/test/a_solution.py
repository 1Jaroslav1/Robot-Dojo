import numpy as np


def mixer(L, k, b):
    d = L / np.sqrt(2.0)
    return np.array([[k, k, k, k],
                     [-k * d, k * d, k * d, -k * d],
                     [-k * d, -k * d, k * d, k * d],
                     [-b, b, -b, b]], float)


def rotor_speeds(wrench, L, k, b):
    w2 = np.linalg.solve(mixer(L, k, b), np.asarray(wrench, float))
    return np.sqrt(np.maximum(w2, 0.0))
