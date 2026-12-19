import numpy as np


def task_to_ls(J, dJdq, xdd_des):
    J = np.asarray(J, float)
    return J.copy(), np.asarray(xdd_des, float) - np.asarray(dJdq, float)


def solve_ls(A, b):
    return np.linalg.pinv(np.asarray(A, float)) @ np.asarray(b, float)
