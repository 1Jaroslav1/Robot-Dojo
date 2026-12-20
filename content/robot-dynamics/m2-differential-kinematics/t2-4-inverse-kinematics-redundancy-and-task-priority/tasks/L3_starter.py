from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

# 7-DoF iiwa-like arm, classic DH with a_i = 0 (given)
DH_D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
DH_ALPHA = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
Q_MAX = np.radians([170, 120, 170, 120, 170, 120, 175])
Q_MIN = -Q_MAX


def iiwa_fk_jac(q):
    """(T_0E, 6x7 world-frame Jacobian [J_P; J_R])."""
    T = np.eye(4)
    z, p = [], []
    for i in range(7):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st = np.cos(q[i]), np.sin(q[i])
        ca, sa = np.cos(DH_ALPHA[i]), np.sin(DH_ALPHA[i])
        T = T @ np.array([[ct, -st * ca, st * sa, 0.0],
                          [st, ct * ca, -ct * sa, 0.0],
                          [0.0, sa, ca, DH_D[i]],
                          [0.0, 0.0, 0.0, 1.0]])
    J = np.zeros((6, 7))
    for i in range(7):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def joint_limit_gradient(
    q: NDArray[np.float64],
    q_min: NDArray[np.float64],
    q_max: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Args:
        q: shape (7,)
        q_min: shape (7,)
        q_max: shape (7,)

    Returns:
        shape (7,)
    """
    # TODO
    raise NotImplementedError


def nullspace_projector(J: NDArray[np.float64]) -> NDArray[np.float64]:
    """Args:
        J: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError


def redundant_step(
    J: NDArray[np.float64],
    xdot: NDArray[np.float64],
    q: NDArray[np.float64],
    q_min: NDArray[np.float64],
    q_max: NDArray[np.float64],
    k0: float = 50.0,
) -> NDArray[np.float64]:
    """Args:
        J: shape (6, 7)
        xdot: shape (6,)
        q: shape (7,)
        q_min: shape (7,)
        q_max: shape (7,)

    Returns:
        shape (7,)
    """
    # TODO
    raise NotImplementedError
