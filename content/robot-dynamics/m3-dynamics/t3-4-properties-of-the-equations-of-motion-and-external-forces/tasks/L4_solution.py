import numpy as np


def constrained_dynamics(M, h, tau, Jc, Jcdot_qd):
    M = np.asarray(M, float); Jc = np.atleast_2d(np.asarray(Jc, float))
    n, k = M.shape[0], Jc.shape[0]
    K = np.block([[M, -Jc.T], [Jc, np.zeros((k, k))]])
    rhs = np.concatenate([np.asarray(tau, float) - np.asarray(h, float), -np.atleast_1d(np.asarray(Jcdot_qd, float))])
    x = np.linalg.solve(K, rhs)
    return x[:n], x[n:]


def pinned_2r_contact_force(q, m1, m2, l1, l2, tau):
    s1, c1 = np.sin(q[0]), np.cos(q[0]); s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1]); c2 = np.cos(q[1])
    J = np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])
    M = np.array([[(m1 + m2) * l1 ** 2 + m2 * l2 ** 2 + 2 * m2 * l1 * l2 * c2, m2 * l2 ** 2 + m2 * l1 * l2 * c2],
                  [m2 * l2 ** 2 + m2 * l1 * l2 * c2, m2 * l2 ** 2]])
    g = 9.81 * np.array([(m1 + m2) * l1 * c1 + m2 * l2 * c12, m2 * l2 * c12])
    # at rest b = 0 and Jdot qd = 0
    _, lam = constrained_dynamics(M, g, tau, J, np.zeros(2))
    return lam
