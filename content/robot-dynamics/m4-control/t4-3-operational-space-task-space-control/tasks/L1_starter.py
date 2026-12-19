import numpy as np


def task_inertia(J, M):
    """Operational-space (task-space) inertia Lambda = (J M^-1 J^T)^-1."""
    # TODO
    return np.zeros((np.shape(J)[0], np.shape(J)[0]))


def dyn_consistent_inverse(J, M):
    """Dynamically consistent generalised inverse J_bar = M^-1 J^T Lambda."""
    # TODO
    return np.zeros((np.shape(J)[1], np.shape(J)[0]))
