from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def bottom_speed(l: float, theta0: float, g: float = 9.81) -> float:
    """Speed of a point-mass pendulum at the bottom after release from rest at theta0 (rad)."""
    raise NotImplementedError


def bottom_tension(m: float, l: float, theta0: float, g: float = 9.81) -> float:
    """Rod tension at the bottom of the swing."""
    raise NotImplementedError


def simulate_pendulum(
    l: float,
    theta0: float,
    g: float,
    dt: float,
    t_end: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    """RK4 for theta_ddot = -(g/l) sin(theta), released from rest.
    Return (t, theta, omega), each of shape (n+1,), n = round(t_end/dt).

    Returns:
        ((N,), (N,), (N,))
    """
    raise NotImplementedError


def measure_bottom(
    m: float,
    l: float,
    theta0: float,
    g: float = 9.81,
    dt: float = 1e-3,
) -> tuple[float, float]:
    """Simulate until theta first crosses 0, interpolate, return (speed, tension)."""
    raise NotImplementedError


def double_pendulum_energy(
    state: ArrayLike,
    m1: float,
    m2: float,
    l1: float,
    l2: float,
    g: float = 9.81,
) -> float:
    """state = (theta1, theta2, omega1, omega2), angles from the downward vertical,
    point masses, V = 0 at the pivot height. Return T + V.

    Args:
        state: shape (4,)
    """
    raise NotImplementedError
