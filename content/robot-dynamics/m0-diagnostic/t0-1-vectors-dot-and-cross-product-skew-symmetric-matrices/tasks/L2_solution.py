import numpy as np


def skew(a):
    a = np.asarray(a, float)
    x, y, z = a[..., 0], a[..., 1], a[..., 2]
    o = np.zeros_like(x)
    S = np.stack([np.stack([o, -z, y], -1),
                  np.stack([z, o, -x], -1),
                  np.stack([-y, x, o], -1)], -2)
    return S


def unskew(S):
    S = np.asarray(S, float)
    K = 0.5 * (S - np.swapaxes(S, -1, -2))
    return np.stack([K[..., 2, 1], K[..., 0, 2], K[..., 1, 0]], -1)


def cross_batch(A, B):
    return (skew(A) @ np.asarray(B, float)[..., None])[..., 0]
