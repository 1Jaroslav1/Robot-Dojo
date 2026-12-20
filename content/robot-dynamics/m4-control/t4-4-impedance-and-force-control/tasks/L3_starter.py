from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def hybrid_controller(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    x_d: float,
    dx_d: float,
    ddx_d: float,
    F_meas: float,
    F_d: float,
    model: dict,
) -> NDArray[np.float64]:
    """Hybrid force/position control of a 2R arm wiping a horizontal table.
    The table top is the line y = -0.3 m; its normal points up (+y).
      * x (along the table): track x_d(t) with velocity dx_d and acceleration ddx_d (scalars).
      * y (normal): press down so the table pushes back with F_d newtons.
    F_meas >= 0 is the measured normal force the table applies to the tip.
    model: M, b, g, J (2 x 2), Jdot_dq, fk. Choose your own gains. Return tau (2,).

    Args:
        q: shape (2,)
        dq: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO: motion control along x, force control along y
    return model["g"](q)
