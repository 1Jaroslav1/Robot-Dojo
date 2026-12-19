import numpy as np


def _T(C, r):
    T = np.eye(4)
    T[:3, :3], T[:3, 3] = C, r
    return T


def _rot(u, a):
    u = np.asarray(u, float) / np.linalg.norm(u)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _inv(T):
    return _T(T[:3, :3].T, -T[:3, :3].T @ T[:3, 3])


def _angle(C):
    return float(np.arccos(np.clip((np.trace(C) - 1) / 2, -1, 1)))


def _data(seed, n, noise=0.0):
    rng = np.random.default_rng(seed)
    X = _T(_rot(rng.normal(size=3), rng.uniform(0.3, 2.0)), rng.normal(size=3) * 0.1)
    As, Bs = [], []
    for _ in range(n):
        B = _T(_rot(rng.normal(size=3), rng.uniform(0.3, 2.5)), rng.normal(size=3) * 0.3)
        A = X @ B @ _inv(X)
        if noise:
            A = A @ _T(_rot(rng.normal(size=3), noise * abs(rng.normal())), noise * rng.normal(size=3))
        As.append(A)
        Bs.append(B)
    return X, As, Bs


def test_noise_free_recovery():
    for seed in (81, 82, 83):
        X, As, Bs = _data(seed, 8)
        Xh = np.asarray(hand_eye(As, Bs), float)
        close(Xh[:3, :3], X[:3, :3], 1e-8)
        close(Xh[:3, 3], X[:3, 3], 1e-8)


def test_result_is_valid_transform():
    X, As, Bs = _data(84, 6)
    Xh = np.asarray(hand_eye(As, Bs), float)
    close(Xh.shape, (4, 4), 0)
    close(Xh[:3, :3].T @ Xh[:3, :3], np.eye(3), 1e-10)
    close(np.linalg.det(Xh[:3, :3]), 1.0, 1e-10)
    close(Xh[3], [0, 0, 0, 1], 1e-12)


def test_minimum_two_motions():
    X, As, Bs = _data(85, 2)
    close(hand_eye(As, Bs), X, 1e-8)


def test_small_noise():
    X, As, Bs = _data(86, 20, noise=1e-4)
    Xh = np.asarray(hand_eye(As, Bs), float)
    assert _angle(X[:3, :3].T @ Xh[:3, :3]) < 5e-3, "rotation error above 5 mrad"
    assert np.linalg.norm(Xh[:3, 3] - X[:3, 3]) < 5e-3, "translation error above 5 mm"
