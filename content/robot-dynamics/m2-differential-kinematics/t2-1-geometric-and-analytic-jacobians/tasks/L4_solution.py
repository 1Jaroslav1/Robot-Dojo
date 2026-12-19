import numpy as np


def jacobian_planar(q, lengths):
    q = np.asarray(q, float)
    l = np.asarray(lengths, float)
    phi = np.cumsum(q)
    n = len(q)
    J = np.zeros((2, n))
    for i in range(n):
        J[0, i] = -np.sum(l[i:] * np.sin(phi[i:]))
        J[1, i] = np.sum(l[i:] * np.cos(phi[i:]))
    return J


def jacobian_dot_planar(q, qd, lengths):
    q = np.asarray(q, float)
    l = np.asarray(lengths, float)
    phi = np.cumsum(q)
    phid = np.cumsum(np.asarray(qd, float))
    n = len(q)
    Jd = np.zeros((2, n))
    for i in range(n):
        Jd[0, i] = -np.sum(l[i:] * np.cos(phi[i:]) * phid[i:])
        Jd[1, i] = -np.sum(l[i:] * np.sin(phi[i:]) * phid[i:])
    return Jd
