import numpy as np


def impedance_controller(q, dq, x0, model, K, D):
    """Cartesian impedance (spring K, damper D at the tip) with gravity compensation:
        tau = J^T (K (x0 - x) - D dx) + g(q),   x = fk(q), dx = J dq
    model: M, b, g, J (2 x n), Jdot_dq, fk. K, D: 2x2."""
    # TODO
    return np.zeros(len(q))
