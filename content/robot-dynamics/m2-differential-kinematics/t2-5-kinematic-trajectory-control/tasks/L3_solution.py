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


def rotation_error(R_d, R):
    E = np.asarray(R_d) @ np.asarray(R).T
    th = np.arccos(np.clip((np.trace(E) - 1.0) / 2.0, -1.0, 1.0))
    v = np.array([E[2, 1] - E[1, 2], E[0, 2] - E[2, 0], E[1, 0] - E[0, 1]])
    if th < 1e-9:
        return 0.5 * v
    return th / (2.0 * np.sin(th)) * v


def pose_step(q, p_d, R_d, v_d, w_d, Kp=20.0, Ko=20.0):
    T, J = ur5_fk_jac(q)
    xd = np.concatenate([np.asarray(v_d, float) + Kp * (np.asarray(p_d, float) - T[:3, 3]),
                         np.asarray(w_d, float) + Ko * rotation_error(R_d, T[:3, :3])])
    return np.linalg.solve(J, xd)
