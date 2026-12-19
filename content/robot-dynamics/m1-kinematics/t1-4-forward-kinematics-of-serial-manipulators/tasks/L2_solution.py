import numpy as np


def fk_3r(q, lengths):
    a = np.cumsum(np.asarray(q, float))
    l = np.asarray(lengths, float)
    return np.array([np.sum(l * np.cos(a)), np.sum(l * np.sin(a)), a[-1]])
