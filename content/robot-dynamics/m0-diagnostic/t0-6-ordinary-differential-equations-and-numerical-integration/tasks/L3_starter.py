from __future__ import annotations
from collections.abc import Callable
import numpy as np
from numpy.typing import ArrayLike, NDArray


def euler_step(f: Callable, t: float, x: NDArray[np.float64], dt: float) -> NDArray[np.float64]:
    """One explicit Euler step.

    Args:
        x: shape (1,)

    Returns:
        shape (1,)
    """
    raise NotImplementedError


def rk4_step(f: Callable, t: float, x: NDArray[np.float64], dt: float) -> NDArray[np.float64]:
    """One classic RK4 step.

    Args:
        x: shape (1,)

    Returns:
        shape (1,)
    """
    raise NotImplementedError


def integrate(
    step: Callable,
    f: Callable,
    x0: NDArray[np.float64],
    t_end: float,
    n: int,
) -> NDArray[np.float64]:
    """Apply `step` n times with dt = t_end / n from t = 0; return the final state.

    Args:
        x0: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def errors_at_T(
    step: Callable,
    f: Callable,
    x0: NDArray[np.float64],
    T: float,
    exact_T: ArrayLike,
    dts: NDArray[np.float64],
) -> NDArray[np.float64]:
    """For every dt in dts (each divides T): max |integrate(...) - exact_T|. Returns an array.

    Args:
        x0: shape (N,), where N can be any size
        exact_T: shape (N,), where N can be any size
        dts: shape (N,), where N can be any size

    Returns:
        shape (N,), where N can be any size
    """
    raise NotImplementedError


def convergence_order(dts: NDArray[np.float64], errors: NDArray[np.float64]) -> float:
    """Least-squares slope of log(errors) against log(dts).

    Args:
        dts: shape (N,), where N can be any size
        errors: shape (N,), where N can be any size
    """
    raise NotImplementedError


def max_stable_dt_euler(A: ArrayLike) -> float:
    """Largest dt for which explicit Euler on x_dot = A x keeps |1 + lambda dt| <= 1 for every eigenvalue.
    A may be a scalar or a square matrix. Return 0.0 if no dt > 0 works, np.inf if every dt works.

    Args:
        A: a number or (N, M)
    """
    raise NotImplementedError


def rk4_amplification(z):
    """RK4 amplification factor R(z) for x_dot = lambda x, z = lambda dt (z may be complex)."""
    raise NotImplementedError


def max_stable_dt_rk4_real(lam: float) -> float:
    """Largest dt with |R(lam dt)| <= 1 for real lam < 0, found by bisection (to 1e-12 relative)."""
    raise NotImplementedError
