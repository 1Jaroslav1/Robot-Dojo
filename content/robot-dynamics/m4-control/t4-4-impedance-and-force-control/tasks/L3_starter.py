import numpy as np


def hybrid_controller(q, dq, x_d, dx_d, ddx_d, F_meas, F_d, model):
    """Hybrid force/position control of a 2R arm wiping a horizontal table.
    The table top is the line y = -0.3 m; its normal points up (+y).
      * x (along the table): track x_d(t) with velocity dx_d and acceleration ddx_d (scalars).
      * y (normal): press down so the table pushes back with F_d newtons.
    F_meas >= 0 is the measured normal force the table applies to the tip.
    model: M, b, g, J (2 x 2), Jdot_dq, fk. Choose your own gains. Return tau (2,)."""
    # TODO: motion control along x, force control along y
    return model["g"](q)
