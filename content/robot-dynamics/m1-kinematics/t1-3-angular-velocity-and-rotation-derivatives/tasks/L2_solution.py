import numpy as np


def _skew(w):
    return np.array([[0.0, -w[2], w[1]], [w[2], 0.0, -w[0]], [-w[1], w[0], 0.0]])


def _qmul(p, q):
    pw, pv = p[0], p[1:]
    qw, qv = q[0], q[1:]
    return np.concatenate([[pw * qw - pv @ qv], pw * qv + qw * pv + np.cross(pv, qv)])


def step_rotmat(C, omega_B, dt):
    C = np.asarray(C, float)
    return C + dt * C @ _skew(np.asarray(omega_B, float))


def step_quat(q, omega_B, dt):
    q = np.asarray(q, float)
    return q + dt * 0.5 * _qmul(q, np.concatenate([[0.0], np.asarray(omega_B, float)]))


def reorthonormalize(C):
    U, _, Vt = np.linalg.svd(np.asarray(C, float))
    if np.linalg.det(U @ Vt) < 0:
        U[:, -1] *= -1
    return U @ Vt


def drift_histories(omega_B, dt, T):
    n = int(round(T / dt))
    C = np.eye(3)
    q = np.array([1.0, 0.0, 0.0, 0.0])
    orth = np.zeros(n + 1)
    norm = np.zeros(n + 1)
    for k in range(1, n + 1):
        C = step_rotmat(C, omega_B, dt)
        q = step_quat(q, omega_B, dt)
        orth[k] = np.linalg.norm(C.T @ C - np.eye(3))
        norm[k] = abs(np.linalg.norm(q) - 1.0)
    return orth, norm
