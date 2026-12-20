from __future__ import annotations
import numpy as np
from numpy.typing import NDArray


def transition_matrix(
    k_env: float,
    Kf: float,
    m: float,
    D: float,
    dt: float,
) -> NDArray[np.float64]:
    """1-DoF force control against a spring wall, sampled at dt, with the force
    sensor one sample late. State s_k = [x_k, v_k, x_{k-1}] (x = penetration):
        u_k     = F_d + Kf (F_d - k_env x_{k-1}) - D v_k
        v_{k+1} = v_k + dt / m (u_k - k_env x_k)
        x_{k+1} = x_k + dt v_{k+1}
    Return the 3x3 matrix A with s_{k+1} = A s_k + const.

    Returns:
        shape (3, 3)
    """
    # TODO
    return np.eye(3)


def stability_limit(Kf: float, m: float, D: float, dt: float) -> float:
    """Largest k_env [N/m] for which the loop is stable (spectral radius of A < 1).
    Search k_env in [1, 1e9] (bisection on log k_env is a good idea)."""
    # TODO
    return 0.0
