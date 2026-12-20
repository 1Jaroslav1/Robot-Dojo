from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import ArrayLike, NDArray


def pendulum_rhs(
    t: float,
    s: NDArray[np.float64],
    m: float,
    l: float,
    g: float,
    c: float,
) -> NDArray[np.float64]:
    """s = (theta, omega, W). theta_dd = -(g/l) sin(theta) - c omega / (m l^2); W_dot = c omega^2 (power lost in the damper).

    Args:
        s: shape (3,)

    Returns:
        shape (3,)
    """
    raise NotImplementedError


def rk4(f: Callable, s0: NDArray[np.float64], t_end: float, n: int) -> NDArray[np.float64]:
    """n classic RK4 steps from t = 0 to t_end; return the final state.

    Args:
        s0: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def energy(theta: ArrayLike, omega: ArrayLike, m: float, l: float, g: float) -> ArrayLike:
    """Kinetic + potential energy, V = 0 at the bottom (theta = 0).

    Args:
        theta: a number or (2,)
        omega: a number or (2,)

    Returns:
        a number or (2,)
    """
    raise NotImplementedError


def energy_rate(s: NDArray[np.float64], m: float, l: float, g: float, c: float) -> float:
    """dE/dt along the motion, from the chain rule: dE/dtheta * theta_dot + dE/domega * omega_dot.

    Args:
        s: shape (3,)
    """
    raise NotImplementedError


def energy_at(
    t_end: float,
    n: int,
    theta0: float,
    omega0: float,
    m: float,
    l: float,
    g: float,
    c: float,
) -> float:
    """Energy at t_end after integrating with n RK4 steps."""
    raise NotImplementedError


def observed_order(
    t_end: float,
    n: int,
    theta0: float,
    omega0: float,
    m: float,
    l: float,
    g: float,
    c: float,
) -> float:
    """log2(|E_n - E_2n| / |E_2n - E_4n|), the order seen in the energy without an exact solution."""
    raise NotImplementedError
