import numpy as np


def nullspace_two_tasks(J1, b1, J2, b2):
    J1 = np.asarray(J1, float); J2 = np.asarray(J2, float)
    P1 = np.linalg.pinv(J1)
    ddq1 = P1 @ b1
    N1 = np.eye(J1.shape[1]) - P1 @ J1
    return ddq1 + N1 @ np.linalg.pinv(J2 @ N1, 1e-10) @ (np.asarray(b2, float) - J2 @ ddq1)


def torques(M, h, ddq):
    return np.asarray(M, float) @ np.asarray(ddq, float) + np.asarray(h, float)
