import numpy as np


def ctc(q, dq, q_d, dq_d, ddq_d, model, Kp, Kd):
    """Computed-torque control:
        tau = M(q) (ddq_d + Kd (dq_d - dq) + Kp (q_d - q)) + b(q, dq) + g(q)
    model["M"](q), model["b"](q, dq), model["g"](q) give the arm model.
    Kp, Kd: scalars or n x n matrices."""
    # TODO
    return np.zeros(len(q))
