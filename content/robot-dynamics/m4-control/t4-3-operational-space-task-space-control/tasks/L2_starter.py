import numpy as np


def osc_controller(q, dq, x_d, dx_d, ddx_d, model, Kp, Kd, Kn):
    """Operational-space control of the tip POSITION of a redundant planar arm.
    model: M(q), b(q, dq), g(q), J(q) (2 x n), Jdot_dq(q, dq) (2,), fk(q) (2,).
        x = fk(q), dx = J dq
        a* = ddx_d + Kd (dx_d - dx) + Kp (x_d - x)
        Lambda = (J M^-1 J^T)^-1
        F = Lambda (a* - Jdot_dq) + Lambda J M^-1 b          (mu folded in)
        tau = J^T F + g(q) + N^T (-Kn dq),   N^T = I - J^T J_bar^T,  J_bar = M^-1 J^T Lambda
    (J^T p + N^T g = g, so adding g(q) in full compensates gravity in task and null space.)
    Kp, Kd: scalars or 2x2; Kn: scalar joint damping inside the null space."""
    # TODO
    return model["g"](q)
