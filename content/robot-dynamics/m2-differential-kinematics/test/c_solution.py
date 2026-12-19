import numpy as np

UR5_D = [0.089159, 0.0, 0.0, 0.10915, 0.09465, 0.0823]
UR5_A = [0.0, -0.425, -0.39225, 0.0, 0.0, 0.0]
UR5_ALPHA = [np.pi / 2, 0.0, 0.0, np.pi / 2, -np.pi / 2, 0.0]


def ur5_fk_jac(q):
    """(T_0E, 6x6 geometric Jacobian [J_P; J_R]) of the UR5, both in the base (world) frame."""
    T = np.eye(4)
    z, p = [], []
    for i in range(6):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st = np.cos(q[i]), np.sin(q[i])
        ca, sa = np.cos(UR5_ALPHA[i]), np.sin(UR5_ALPHA[i])
        T = T @ np.array([[ct, -st * ca, st * sa, UR5_A[i] * ct],
                          [st, ct * ca, -ct * sa, UR5_A[i] * st],
                          [0.0, sa, ca, UR5_D[i]],
                          [0.0, 0.0, 0.0, 1.0]])
    J = np.zeros((6, 6))
    for i in range(6):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def rotvec(R):
    """Rotation vector (axis * angle) of a rotation matrix."""
    th = np.arccos(np.clip((np.trace(R) - 1.0) / 2.0, -1.0, 1.0))
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if th < 1e-9:
        return 0.5 * v
    if th > np.pi - 1e-6:
        M = (R + np.eye(3)) / 2.0
        i = int(np.argmax(np.diag(M)))
        return th * M[:, i] / np.sqrt(M[i, i])
    return th / (2.0 * np.sin(th)) * v


def pose_error(T_d, T):
    """6D error [p_d - p; orientation error] used by the solver."""
    e_p = T_d[:3, 3] - T[:3, 3]
    # fixed: J_R is expressed in the world frame, so the orientation error must be too.
    # rotvec(C^T C_d) is the error in the end-effector frame; rotvec(C_d C^T) is the world-frame one.
    e_o = rotvec(T_d[:3, :3] @ T[:3, :3].T)
    return np.concatenate([e_p, e_o])


def ik_solve(q0, T_d, tol=1e-6, max_iter=100, lam=1e-3, max_step=0.5):
    """Damped Newton IK for a UR5 pose. Returns (q, iterations, success)."""
    q = np.array(q0, float)
    for it in range(max_iter + 1):
        T, J = ur5_fk_jac(q)
        e = pose_error(T_d, T)
        if np.linalg.norm(e) < tol:
            return q, it, True
        if it == max_iter:
            break
        dq = J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(6), e)
        m = np.max(np.abs(dq))
        if m > max_step:
            dq *= max_step / m
        q = q + dq
    return q, max_iter, False
