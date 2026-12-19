import numpy as np


def task_to_ls(J, dJdq, xdd_des):
    """Write the acceleration task J ddq + Jdot dq = xdd_des as min ||A ddq - b||^2.
    Return (A, b)."""
    # TODO
    return np.zeros_like(np.asarray(J, float)), np.zeros(len(xdd_des))


def solve_ls(A, b):
    """Minimum-norm least-squares solution of min ||A x - b||^2."""
    # TODO
    return np.zeros(np.shape(A)[1])
