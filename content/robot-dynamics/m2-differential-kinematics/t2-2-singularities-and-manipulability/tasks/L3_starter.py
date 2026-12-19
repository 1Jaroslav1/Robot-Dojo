import numpy as np

UR5_D = [0.089159, 0.0, 0.0, 0.10915, 0.09465, 0.0823]
UR5_A = [0.0, -0.425, -0.39225, 0.0, 0.0, 0.0]
UR5_ALPHA = [np.pi / 2, 0.0, 0.0, np.pi / 2, -np.pi / 2, 0.0]


def ur5_frames(q):
    T = np.eye(4)
    F = [T]
    for i in range(6):
        ct, st = np.cos(q[i]), np.sin(q[i])
        ca, sa = np.cos(UR5_ALPHA[i]), np.sin(UR5_ALPHA[i])
        T = T @ np.array([[ct, -st * ca, st * sa, UR5_A[i] * ct],
                          [st, ct * ca, -ct * sa, UR5_A[i] * st],
                          [0.0, sa, ca, UR5_D[i]],
                          [0.0, 0.0, 0.0, 1.0]])
        F.append(T)
    return F


def ur5_jacobian(q):
    """6x6 geometric Jacobian [J_P; J_R] in the base frame (given)."""
    F = ur5_frames(q)
    J = np.zeros((6, 6))
    for i in range(6):
        z = F[i][:3, 2]
        J[:3, i] = np.cross(z, F[-1][:3, 3] - F[i][:3, 3])
        J[3:, i] = z
    return J


def sigma_min(J):
    # TODO
    raise NotImplementedError


def lost_direction(J):
    # TODO
    raise NotImplementedError


def find_singular_angles(q, joint, n=720, tol=1e-6):
    # TODO: scan, find local minima of sigma_min, refine them, keep the ones below tol
    raise NotImplementedError
