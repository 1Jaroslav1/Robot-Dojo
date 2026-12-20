from __future__ import annotations
import numpy as np

def ctc_gains(omega_n: float, zeta: float) -> tuple[float, float]:
    """Computed-torque gains for the error dynamics e'' + Kd e' + Kp e = 0.
    Return (Kp, Kd) as scalars (the same gain on every joint)."""
    # TODO
    return 0.0, 0.0
