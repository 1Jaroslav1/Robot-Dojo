import numpy as np


def pairwise_distances(P, Q=None):
    P = np.asarray(P, dtype=float)
    Q = P if Q is None else np.asarray(Q, dtype=float)
    D = P[:, None, :] - Q[None, :, :]          # (N, M, d)
    return np.sqrt(np.sum(D * D, axis=-1))     # (N, M)


def pairwise_loop(P):
    P = np.asarray(P, dtype=float)
    n = P.shape[0]
    out = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            out[i, j] = np.sqrt(np.sum((P[i] - P[j]) ** 2))
    return out


def nearest_neighbour(P):
    D = pairwise_distances(P)
    np.fill_diagonal(D, np.inf)
    return np.argmin(D, axis=1)
