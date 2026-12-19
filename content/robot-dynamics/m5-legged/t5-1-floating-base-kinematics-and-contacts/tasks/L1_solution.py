def generalized_dims(n_legs, joints_per_leg, base="quaternion"):
    """Return (n_q, n_u): number of position and velocity coordinates."""
    base_q = {"quaternion": 7, "euler": 6, "planar": 3}
    base_u = {"quaternion": 6, "euler": 6, "planar": 3}
    if base not in base_q:
        raise ValueError(f"unknown base type {base!r}")
    nj = int(n_legs) * int(joints_per_leg)
    return base_q[base] + nj, base_u[base] + nj
