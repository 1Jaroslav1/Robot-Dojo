import numpy as np


def det_jacobian_2r(q, l1, l2):
    return l1 * l2 * np.sin(q[1])


SINGULAR_Q2 = [0.0, np.pi]
