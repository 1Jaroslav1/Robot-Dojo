import numpy as np


def quat_mul(p, q):
    pw, px, py, pz = p
    qw, qx, qy, qz = q
    return np.array([
        pw * qw - px * qx - py * qy - pz * qz,
        pw * qx + px * qw + py * qz - pz * qy,
        pw * qy - px * qz + py * qw + pz * qx,
        pw * qz + px * qy - py * qx + pz * qw,
    ])


def slerp(q0, q1, t):
    q0 = np.asarray(q0, float)
    q1 = np.asarray(q1, float)
    d = float(np.dot(q0, q1))
    if d < 0:
        q1, d = -q1, -d
    if d > 0.9995:
        q = (1 - t) * q0 + t * q1
        return q / np.linalg.norm(q)
    th = np.arccos(d)
    return (np.sin((1 - t) * th) * q0 + np.sin(t * th) * q1) / np.sin(th)


def _euler_to_quat(chi):
    z, y, x = chi
    qz = np.array([np.cos(z / 2), 0, 0, np.sin(z / 2)])
    qy = np.array([np.cos(y / 2), 0, np.sin(y / 2), 0])
    qx = np.array([np.cos(x / 2), np.sin(x / 2), 0, 0])
    return quat_mul(quat_mul(qz, qy), qx)


def max_path_deviation(chi0, chi1, n=50):
    chi0 = np.asarray(chi0, float)
    chi1 = np.asarray(chi1, float)
    qa, qb = _euler_to_quat(chi0), _euler_to_quat(chi1)
    worst = 0.0
    for t in np.linspace(0, 1, n):
        qe = _euler_to_quat((1 - t) * chi0 + t * chi1)
        qs = slerp(qa, qb, t)
        worst = max(worst, 2 * np.arccos(min(1.0, abs(float(np.dot(qe, qs))))))
    return worst
