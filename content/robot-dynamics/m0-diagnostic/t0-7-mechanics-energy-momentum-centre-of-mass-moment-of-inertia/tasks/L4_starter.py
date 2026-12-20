from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def box_inertia(m: float, a: float, b: float, c: float) -> NDArray[np.float64]:
    """3x3 inertia tensor of a solid box (sides a, b, c along its own x, y, z) about its CoM.

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def cylinder_inertia(m: float, r: float, h: float) -> NDArray[np.float64]:
    """3x3 inertia tensor of a solid cylinder (radius r, height h, axis = own z) about its CoM.

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def rotate_inertia(I: NDArray[np.float64], C: NDArray[np.float64]) -> NDArray[np.float64]:
    """Express a tensor given in a part frame in the body frame; C maps part -> body coordinates.

    Args:
        I: shape (3, 3)
        C: shape (3, 3)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def parallel_axis_3d(
    I_c: NDArray[np.float64],
    m: float,
    d: NDArray[np.float64],
) -> NDArray[np.float64]:
    """3D Steiner: tensor about a point displaced by -d from the CoM (d = CoM - point).

    Args:
        I_c: shape (3, 3)
        d: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def composite_inertia(parts: list) -> tuple[float, NDArray[np.float64], NDArray[np.float64]]:
    """parts: list of dicts with keys "m", "I", "C", "p". Return (m_total, com, I_about_com).

    Returns:
        (·, (3,), (3, 3))
    """
    raise NotImplementedError


def mc_inertia_box(
    m: float,
    dims: NDArray[np.float64],
    C: NDArray[np.float64],
    p: NDArray[np.float64],
    n: int,
    rng,
) -> NDArray[np.float64]:
    """Monte-Carlo inertia tensor about the body origin of a solid box (sides dims, orientation C,
    centre p), using n uniform samples drawn from rng.

    Args:
        dims: shape (3,)
        C: shape (3, 3)
        p: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError
