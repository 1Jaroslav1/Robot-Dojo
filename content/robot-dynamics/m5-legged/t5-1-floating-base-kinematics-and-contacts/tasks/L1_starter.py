def generalized_dims(n_legs, joints_per_leg, base="quaternion"):
    """Return (n_q, n_u): number of position and velocity coordinates.

    base: "quaternion" (3D, 4 numbers for orientation), "euler" (3D, 3 angles)
          or "planar" (x, z, theta).
    """
    # TODO: count base coordinates for q and for u, then add the joints
    raise NotImplementedError("generalized_dims")
