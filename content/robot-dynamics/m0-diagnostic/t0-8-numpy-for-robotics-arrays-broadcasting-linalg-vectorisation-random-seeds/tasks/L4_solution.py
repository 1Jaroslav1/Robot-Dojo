import numpy as np


def fk_3r_batch(Q, L):
    Q = np.asarray(Q, dtype=float)
    L = np.asarray(L, dtype=float)
    th = np.cumsum(Q, axis=1)                      # (N, 3) absolute angles
    out = np.empty((Q.shape[0], 3))
    out[:, 0] = np.cos(th) @ L
    out[:, 1] = np.sin(th) @ L
    out[:, 2] = th[:, 2]
    return out


def joint_positions_batch(Q, L):
    Q = np.asarray(Q, dtype=float)
    L = np.asarray(L, dtype=float)
    th = np.cumsum(Q, axis=1)
    links = np.stack([L * np.cos(th), L * np.sin(th)], axis=-1)   # (N, 3, 2)
    out = np.zeros((Q.shape[0], 4, 2))
    np.cumsum(links, axis=1, out=out[:, 1:, :])
    return out


def jacobian_3r_batch(Q, L):
    Q = np.asarray(Q, dtype=float)
    L = np.asarray(L, dtype=float)
    th = np.cumsum(Q, axis=1)
    lc = L * np.cos(th)                             # (N, 3)
    ls = L * np.sin(th)
    tail_c = np.cumsum(lc[:, ::-1], axis=1)[:, ::-1]   # sum over i >= j
    tail_s = np.cumsum(ls[:, ::-1], axis=1)[:, ::-1]
    J = np.empty((Q.shape[0], 3, 3))
    J[:, 0, :] = -tail_s
    J[:, 1, :] = tail_c
    J[:, 2, :] = 1.0
    return J


def fd_jacobian_batch(Q, L, h=1e-6):
    Q = np.asarray(Q, dtype=float)
    J = np.empty((Q.shape[0], 3, 3))
    for j in range(3):
        E = np.zeros(3)
        E[j] = h
        J[:, :, j] = (fk_3r_batch(Q + E, L) - fk_3r_batch(Q - E, L)) / (2 * h)
    return J
