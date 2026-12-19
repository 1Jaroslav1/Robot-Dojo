import numpy as np

LENGTHS = np.array([0.5, 0.4, 0.3])  # planar 3R arm (given)


def fk_3r(q):
    phi = np.cumsum(q)
    return np.array([np.sum(LENGTHS * np.cos(phi)), np.sum(LENGTHS * np.sin(phi))])


def jac_3r(q):
    phi = np.cumsum(q)
    J = np.zeros((2, 3))
    for i in range(3):
        J[0, i] = -np.sum(LENGTHS[i:] * np.sin(phi[i:]))
        J[1, i] = np.sum(LENGTHS[i:] * np.cos(phi[i:]))
    return J


def dls(J, v, lam):
    J = np.asarray(J, float)
    return J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(J.shape[0]), np.asarray(v, float))


def dls_controller(q, p_d, v_d, lam=0.05, K=10.0):
    return dls(jac_3r(q), np.asarray(v_d, float) + K * (np.asarray(p_d, float) - fk_3r(q)), lam)
