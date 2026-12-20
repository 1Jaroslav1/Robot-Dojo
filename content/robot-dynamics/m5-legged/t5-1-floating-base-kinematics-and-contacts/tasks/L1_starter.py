from __future__ import annotations
import numpy as np

def generalized_dims(n_legs: int, joints_per_leg: int, base: str = "quaternion") -> tuple[int, int]:
    """Return (n_q, n_u): number of position and velocity coordinates.

    base: "quaternion" (3D, 4 numbers for orientation), "euler" (3D, 3 angles)
          or "planar" (x, z, theta).
    """
    # TODO: count base coordinates for q and for u, then add the joints
    raise NotImplementedError("generalized_dims")
