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
    # TODO
    raise NotImplementedError


def pose_step(q, p_d, R_d, v_d, w_d, Kp=20.0, Ko=20.0):
    # TODO
    raise NotImplementedError
