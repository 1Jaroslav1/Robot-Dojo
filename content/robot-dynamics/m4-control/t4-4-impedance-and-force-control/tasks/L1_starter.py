from __future__ import annotations
import numpy as np

def contact_force(k_robot: float, k_env: float, depth: float) -> tuple[float, float]:
    """The impedance set-point is `depth` metres behind a wall surface.
    Robot spring k_robot [N/m] and wall spring k_env [N/m] act in series.
    Return (F, penetration): the steady contact force [N] and how far the
    end-effector sinks into the wall [m]."""
    # TODO
    return 0.0, 0.0
