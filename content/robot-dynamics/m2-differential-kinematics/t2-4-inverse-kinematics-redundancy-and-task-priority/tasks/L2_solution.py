import numpy as np

UR5_D = [0.089159, 0.0, 0.0, 0.10915, 0.09465, 0.0823]
UR5_A = [0.0, -0.425, -0.39225, 0.0, 0.0, 0.0]
UR5_ALPHA = [np.pi / 2, 0.0, 0.0, np.pi / 2, -np.pi / 2, 0.0]


def ur5_fk_jac(q):
    """(T_0E, 6x6 world-frame Jacobian [J_P; J_R]) of the UR5, classic DH (given)."""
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


def orientation_error(R_d, R):
    E = np.asarray(R_d) @ np.asarray(R).T
    c = np.clip((np.trace(E) - 1.0) / 2.0, -1.0, 1.0)
    th = np.arccos(c)
    v = np.array([E[2, 1] - E[1, 2], E[0, 2] - E[2, 0], E[1, 0] - E[0, 1]])
    if th < 1e-9:
        return 0.5 * v
    if th > np.pi - 1e-6:
        M = (E + np.eye(3)) / 2.0
        i = int(np.argmax(np.diag(M)))
        return th * M[:, i] / np.sqrt(M[i, i])
    return th / (2.0 * np.sin(th)) * v


def _dls_step(J, e, lam=1e-3, max_step=0.5):
    dq = J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(J.shape[0]), e)
    m = np.max(np.abs(dq))
    return dq * (max_step / m) if m > max_step else dq


def ik_position(fk_jac, q0, p_d, tol=1e-6, max_iter=100):
    q = np.array(q0, float)
    for it in range(max_iter + 1):
        T, J = fk_jac(q)
        e = np.asarray(p_d, float) - T[:3, 3]
        if np.linalg.norm(e) < tol:
            return q, it, True
        if it == max_iter:
            break
        q = q + _dls_step(J[:3], e)
    return q, max_iter, False


def ik_pose(fk_jac, q0, T_d, tol=1e-6, max_iter=100):
    q = np.array(q0, float)
    T_d = np.asarray(T_d, float)
    for it in range(max_iter + 1):
        T, J = fk_jac(q)
        e = np.concatenate([T_d[:3, 3] - T[:3, 3], orientation_error(T_d[:3, :3], T[:3, :3])])
        if np.linalg.norm(e) < tol:
            return q, it, True
        if it == max_iter:
            break
        q = q + _dls_step(J, e)
    return q, max_iter, False
