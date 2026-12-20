from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def quat_mul(a, b):
    """Hamilton product, scalar first."""
    w1, x1, y1, z1 = a
    w2, x2, y2, z2 = b
    return np.array([w1*w2 - x1*x2 - y1*y2 - z1*z2,
                     w1*x2 + x1*w2 + y1*z2 - z1*y2,
                     w1*y2 - x1*z2 + y1*w2 + z1*x2,
                     w1*z2 + x1*y2 - y1*x2 + z1*w2])


def quat_to_rot(q):
    """Rotation matrix C(q) (body -> world) of a unit quaternion (w, x, y, z)."""
    w, x, y, z = q
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                     [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                     [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])


def step(state: NDArray[np.float64], f: ArrayLike, params: dict, dt: float) -> NDArray[np.float64]:
    """One RK4 step. state: 13-vector [p, v, q(w,x,y,z), omega_body]; f: 4 rotor thrusts (N).
    Returns the next 13-vector with a unit quaternion.

    Args:
        state: shape (N,), where N can be any size
        f: shape (4,)

    Returns:
        shape (N,), where N can be any size
    """
    # TODO 1: wrench = A @ f (X-configuration allocation matrix from L2)
    # TODO 2: derivative(state) -> [v, T/m C e_z - g e_z, 0.5 q*(0,w), J^-1 (tau - w x J w)]
    # TODO 3: RK4, then normalise the quaternion
    raise NotImplementedError("step")
