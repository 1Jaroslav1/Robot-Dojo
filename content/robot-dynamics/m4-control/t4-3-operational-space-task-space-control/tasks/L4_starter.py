import numpy as np


def osc_controller(q, dq, x_d, dx_d, ddx_d, model, Kp, Kd, Kn):
    """Your operational-space controller from L2 (paste it here)."""
    # TODO
    return model["g"](q)


def kinematic_controller(q, dq, x_d, dx_d, model, Kp, Kd):
    """Kinematic (resolved-rate) control with a joint PD inner loop:
        J_pinv = pseudo-inverse of J(q)
        dq_ref = J_pinv dx_d,   dq_err = J_pinv (x_d - fk(q))   (a small IK step)
        tau = Kp dq_err + Kd (dq_ref - dq) + g(q)
    Kp, Kd: scalar joint gains. No M, no b, no Lambda: the arm's dynamics are
    left to the joint PD."""
    # TODO
    return model["g"](q)
