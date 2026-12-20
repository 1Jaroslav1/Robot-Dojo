from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def box_inertia(m: float, a: float, b: float, c: float) -> NDArray[np.float64]:
    """Inertia of a solid box (sides a, b, c along x, y, z) about its centre, in its own frame.

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def cylinder_inertia(m: float, r: float, h: float) -> NDArray[np.float64]:
    """Inertia of a solid cylinder (radius r, height h, axis along z) about its centre.

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def composite(parts: list) -> tuple[float, NDArray[np.float64], NDArray[np.float64]]:
    """parts: list of {"m", "I" (about own CoM, own frame), "C" (own -> body), "p" (CoM in body frame)}.
    Returns (m_total, com (3,), I_com (3, 3)) with I_com about the composite centre of mass, body axes.

    Returns:
        (·, (3,), (3, 3))
    """
    raise NotImplementedError


def principal(I: NDArray[np.float64]) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """(moments ascending (3,), axes (3, 3) as columns, right-handed: det = +1).

    Args:
        I: shape (3, 3)

    Returns:
        ((3,), (3, 3))
    """
    raise NotImplementedError


def inertia_about(
    I_com: NDArray[np.float64],
    m: float,
    com: NDArray[np.float64],
    point: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Inertia about another point (parallel-axis theorem in 3D).

    Args:
        I_com: shape (3, 3)
        com: shape (3,)
        point: shape (3,)

    Returns:
        shape (3, 3)
    """
    raise NotImplementedError


def kinetic_energy(
    m: float,
    I_com: NDArray[np.float64],
    v_com: NDArray[np.float64],
    omega: NDArray[np.float64],
) -> float:
    """Kinetic energy of a rigid body: translation of the CoM + rotation about it.

    Args:
        I_com: shape (3, 3)
        v_com: shape (3,)
        omega: shape (3,)
    """
    raise NotImplementedError
