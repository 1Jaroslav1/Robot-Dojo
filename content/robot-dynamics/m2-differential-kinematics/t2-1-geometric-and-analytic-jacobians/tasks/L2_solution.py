import numpy as np


def dh_transform(theta, d, a, alpha):
    ct, st, ca, sa = np.cos(theta), np.sin(theta), np.cos(alpha), np.sin(alpha)
    return np.array([[ct, -st * ca, st * sa, a * ct],
                     [st, ct * ca, -ct * sa, a * st],
                     [0.0, sa, ca, d],
                     [0.0, 0.0, 0.0, 1.0]])


def _frames(dh, q, joint_types):
    dh = np.asarray(dh, float)
    n = len(dh)
    types = joint_types or "R" * n
    T = np.eye(4)
    F = [T]
    for i in range(n):
        th0, d, a, al = dh[i]
        if types[i] == "R":
            T = T @ dh_transform(th0 + q[i], d, a, al)
        else:
            T = T @ dh_transform(th0, d + q[i], a, al)
        F.append(T)
    return F, types


def fk_dh(dh, q, joint_types=None):
    return _frames(dh, q, joint_types)[0][-1]


def geometric_jacobian(dh, q, joint_types=None):
    F, types = _frames(dh, q, joint_types)
    n = len(F) - 1
    pE = F[-1][:3, 3]
    J = np.zeros((6, n))
    for i in range(n):
        z = F[i][:3, 2]
        if types[i] == "R":
            J[:3, i] = np.cross(z, pE - F[i][:3, 3])
            J[3:, i] = z
        else:
            J[:3, i] = z
    return J


def fd_jacobian(dh, q, joint_types=None, h=1e-6):
    q = np.asarray(q, float)
    n = len(q)
    R0 = fk_dh(dh, q, joint_types)[:3, :3]
    J = np.zeros((6, n))
    for i in range(n):
        dq = np.zeros(n)
        dq[i] = h
        Tp = fk_dh(dh, q + dq, joint_types)
        Tm = fk_dh(dh, q - dq, joint_types)
        J[:3, i] = (Tp[:3, 3] - Tm[:3, 3]) / (2 * h)
        W = (Tp[:3, :3] - Tm[:3, :3]) / (2 * h) @ R0.T
        J[3:, i] = [W[2, 1], W[0, 2], W[1, 0]]
    return J
