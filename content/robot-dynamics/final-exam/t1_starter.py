from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray

H = 0.5   # height of the shoulder above the base frame origin [m]
L0 = 0.3  # length of the outer link when the prismatic joint is at q3 = 0 [m]
E = 0.1   # tool offset along the negative local z axis of the last link [m]


def fk(q: ArrayLike) -> NDArray[np.float64]:
    """Return T_IE (4x4 homogeneous transform, world <- end effector) for q = (q1, q2, q3).

    T_IE = Trans(0, 0, H) * Rot_z(q1) * Rot_y(q2) * Trans(L0 + q3, 0, -E)

    Args:
        q: shape (3,)

    Returns:
        shape (4, 4)
    """
    # TODO: build the rotation C_IE and the position I_r_IE, then pack them into T.
    raise NotImplementedError


def jacobian(q: ArrayLike) -> NDArray[np.float64]:
    """Geometric Jacobian of the end effector in the world frame, stacked linear first:
    J = [J_P; J_R], shape (6, 3).

    Args:
        q: shape (3,)

    Returns:
        shape (6, 3)
    """
    # TODO: one column per joint. Revolute: [n x (r_E - r_joint); n]. Prismatic: [n; 0].
    raise NotImplementedError
