import numpy as np


def skew(w):
    w1, w2, w3 = np.asarray(w, float)
    return np.array([[0.0, -w3, w2], [w3, 0.0, -w1], [-w2, w1, 0.0]])


def vee(S):
    S = np.asarray(S, float)
    return np.array([S[2, 1], S[0, 2], S[1, 0]])
