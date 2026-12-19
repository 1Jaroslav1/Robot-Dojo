import numpy as np


def constrained_dynamics(M, h, tau, Jc, Jcdot_qd):
    n = np.shape(M)[0]; k = np.shape(Jc)[0]
    # TODO: build and solve the KKT system
    return np.zeros(n), np.zeros(k)


def pinned_2r_contact_force(q, m1, m2, l1, l2, tau):
    return np.zeros(2)  # TODO
