import numpy as np


def mass_matrix(table, q):
    n = len(table)
    # TODO: forward kinematics, COM Jacobians, sum of J^T m J + Jw^T R I R^T Jw
    return np.eye(n)


def gravity_vector(table, q, gvec):
    return np.zeros(len(table))  # TODO


def coriolis_vector(table, q, qd):
    return np.zeros(len(table))  # TODO
