import numpy as np

# ---------------- robot model (given) ----------------
# 7-DoF iiwa-like arm, classic DH: T_i = Rz(q_i) Tz(d_i) Tx(a_i) Rx(alpha_i), a_i = 0
DH_D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
DH_ALPHA = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
Q_MAX = np.radians([170, 120, 170, 120, 170, 120, 175])
Q_MIN = -Q_MAX
QD_MAX = np.array([1.71, 1.71, 1.75, 2.27, 2.44, 3.14, 3.14])


def _dh(theta, d, alpha):
    ct, st, ca, sa = np.cos(theta), np.sin(theta), np.cos(alpha), np.sin(alpha)
    return np.array([[ct, -st * ca, st * sa, 0.0],
                     [st, ct * ca, -ct * sa, 0.0],
                     [0.0, sa, ca, d],
                     [0.0, 0.0, 0.0, 1.0]])


def fk_jacobian(q):
    """Return (T_0E 4x4, geometric Jacobian 6x7 in the world frame, [J_P; J_R])."""
    T = np.eye(4)
    z, p = [], []
    for i in range(7):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        T = T @ _dh(q[i], DH_D[i], DH_ALPHA[i])
    J = np.zeros((6, 7))
    for i in range(7):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def rotvec(R):
    """Rotation vector (axis * angle) of a rotation matrix."""
    c = np.clip((np.trace(R) - 1.0) / 2.0, -1.0, 1.0)
    th = np.arccos(c)
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if th < 1e-9:
        return 0.5 * v
    return th / (2.0 * np.sin(th)) * v


# ---------------- your controller ----------------
K_TASK = 20.0      # task-space feedback gain [1/s]
LAM_MAX = 0.05     # maximum damping
EPS = 0.04         # damping switches on below this smallest singular value
K_NULL = 100.0     # null-space joint-limit gain


def manipulability(J):
    return float(np.sqrt(max(np.linalg.det(J @ J.T), 0.0)))


def controller_step(q, ref, dt):
    T, J = fk_jacobian(q)
    e = np.concatenate([ref["p"] - T[:3, 3], rotvec(ref["R"] @ T[:3, :3].T)])
    xdot = np.concatenate([ref["v"], ref["w"]]) + K_TASK * e
    U, S, Vt = np.linalg.svd(J, full_matrices=False)
    smin = S[-1]
    lam2 = 0.0 if smin >= EPS else LAM_MAX ** 2 * (1.0 - (smin / EPS) ** 2)
    J_dls = Vt.T @ np.diag(S / (S ** 2 + lam2)) @ U.T
    q_mid = 0.5 * (Q_MAX + Q_MIN)
    grad = (q - q_mid) / (Q_MAX - Q_MIN) ** 2
    N = np.eye(7) - Vt.T @ Vt
    qd_task = J_dls @ xdot
    qd_null = N @ (-K_NULL * grad)
    s = np.max(np.abs(qd_task) / QD_MAX)
    if s > 1.0:
        return qd_task / s
    a = 1.0
    for i in range(7):
        if abs(qd_null[i]) > 1e-12:
            a = min(a, (QD_MAX[i] * np.sign(qd_null[i]) - qd_task[i]) / qd_null[i])
    return qd_task + max(a, 0.0) * qd_null
