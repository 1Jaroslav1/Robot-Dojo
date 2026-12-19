import numpy as np


def jacobian_2r(q, l1=1.0, l2=1.0):
    """2x2 position Jacobian of a planar 2R arm at q = (q1, q2) [rad]."""
    q1, q2 = q
    # TODO: differentiate x and y with respect to q1 and q2
    raise NotImplementedError


J_GIVEN = None  # TODO: the Jacobian at q = (0, 90 deg), l1 = l2 = 1
