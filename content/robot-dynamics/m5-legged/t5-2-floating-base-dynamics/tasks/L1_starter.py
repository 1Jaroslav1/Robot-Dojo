from __future__ import annotations
import numpy as np

def eom_dimensions(
    n_legs: int = 4,
    joints_per_leg: int = 3,
    n_contacts: int = 4,
    contact_dim: int = 3,
) -> dict:
    """Shapes of q, u, M, b, g, S, tau, Jc, lambda for a floating-base robot."""
    # TODO
    raise NotImplementedError("eom_dimensions")
