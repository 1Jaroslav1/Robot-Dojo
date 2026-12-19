import numpy as np


def _T(C, r):
    T = np.eye(4)
    T[:3, :3], T[:3, 3] = C, r
    return T


def _rot(u, a):
    u = np.asarray(u, float) / np.linalg.norm(u)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def test_two_motions_recover_X():
    X = _T(_rot([0, 0, 1], 0.5), [0.05, 0.0, 0.1])
    Xi = np.linalg.inv(X)
    Bs = [_T(_rot([1, 0, 0], 0.8), [0.1, 0, 0]), _T(_rot([0, 1, 0], 1.0), [0, 0.2, 0.1])]
    As = [X @ B @ Xi for B in Bs]
    close(hand_eye(As, Bs), X, 1e-8)
