import numpy as np


def nullspace_two_tasks(J1, b1, J2, b2):
    """Strict priority: task 1 (J1 ddq = b1) first, task 2 (J2 ddq = b2) only in
    the null space of task 1:
        ddq1 = J1^+ b1,  N1 = I - J1^+ J1
        ddq  = ddq1 + N1 (J2 N1)^+ (b2 - J2 ddq1)
    Use pseudo-inverses. J2 N1 is rank deficient by construction, so cut tiny
    singular values: np.linalg.pinv(J2 @ N1, 1e-10) (second argument = rcond)."""
    # TODO
    return np.zeros(np.shape(J1)[1])


def torques(M, h, ddq):
    """Inverse dynamics: tau = M ddq + h, with h = b + g."""
    # TODO
    return np.zeros(len(h))
