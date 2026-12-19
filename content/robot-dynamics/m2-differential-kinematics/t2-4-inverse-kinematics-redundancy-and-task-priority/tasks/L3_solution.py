import numpy as np

# 7-DoF iiwa-like arm, classic DH with a_i = 0 (given)
DH_D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
DH_ALPHA = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
Q_MAX = np.radians([170, 120, 170, 120, 170, 120, 175])
Q_MIN = -Q_MAX


def iiwa_fk_jac(q):
    """(T_0E, 6x7 world-frame Jacobian [J_P; J_R])."""
    T = np.eye(4)
    z, p = [], []
    for i in range(7):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st = np.cos(q[i]), np.sin(q[i])
        ca, sa = np.cos(DH_ALPHA[i]), np.sin(DH_ALPHA[i])
        T = T @ np.array([[ct, -st * ca, st * sa, 0.0],
                          [st, ct * ca, -ct * sa, 0.0],
                          [0.0, sa, ca, DH_D[i]],
                          [0.0, 0.0, 0.0, 1.0]])
    J = np.zeros((6, 7))
    for i in range(7):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def joint_limit_gradient(q, q_min, q_max):
    q_min, q_max = np.asarray(q_min, float), np.asarray(q_max, float)
    return (np.asarray(q, float) - 0.5 * (q_min + q_max)) / (q_max - q_min) ** 2


def nullspace_projector(J):
    J = np.asarray(J, float)
    return np.eye(J.shape[1]) - np.linalg.pinv(J) @ J


def redundant_step(J, xdot, q, q_min, q_max, k0=50.0):
    J = np.asarray(J, float)
    return np.linalg.pinv(J) @ np.asarray(xdot, float) + nullspace_projector(J) @ (-k0 * joint_limit_gradient(q, q_min, q_max))
