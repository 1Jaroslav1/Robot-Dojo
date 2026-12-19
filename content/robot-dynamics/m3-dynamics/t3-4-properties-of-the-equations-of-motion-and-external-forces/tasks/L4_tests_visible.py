import numpy as np


def test_unconstrained_direction():
    # two unit masses, the second one is held fixed by the constraint
    M = np.eye(2); h = np.zeros(2); tau = np.array([1.0, 1.0]); Jc = np.array([[0.0, 1.0]])
    qdd, lam = constrained_dynamics(M, h, tau, Jc, np.zeros(1))
    close(qdd, [1.0, 0.0], 1e-12)
    close(lam, [-1.0], 1e-12)
