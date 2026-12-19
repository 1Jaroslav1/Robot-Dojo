import numpy as np


def task_inertia(J, M):
    J = np.asarray(J, float)
    return np.linalg.inv(J @ np.linalg.solve(M, J.T))


def dyn_consistent_inverse(J, M):
    J = np.asarray(J, float)
    return np.linalg.solve(M, J.T) @ task_inertia(J, M)
