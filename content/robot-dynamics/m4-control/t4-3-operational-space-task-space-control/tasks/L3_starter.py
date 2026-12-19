import numpy as np


def osc_pose_controller(q, dq, x_d, model, Kp, Kd, q_post, Kq, Dq):
    """Set-point operational-space control of the tip POSE (x, y, phi) of a planar
    4-DoF arm, plus a posture task in the null space.
    model: M, b, g, J (3 x 4, rows x, y, phi), Jdot_dq (3,), fk(q) -> (x, y, phi).
        e = x_d - fk(q)  (wrap the angle error to [-pi, pi))
        F = Lambda (Kp e - Kd J dq - Jdot_dq) + Lambda J M^-1 b
        tau0 = Kq (q_post - q) - Dq dq
        tau = J^T F + g(q) + N^T tau0,   N^T = I - J^T J_bar^T
    Kp, Kd: scalars or 3x3; Kq, Dq: scalars or 4x4."""
    # TODO
    return model["g"](q)
