from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def lyapunov(dq: ArrayLike, e: ArrayLike, M: NDArray[np.float64], Kp: NDArray[np.float64]) -> float:
    """V = 1/2 dq^T M dq + 1/2 e^T Kp e   (e = q_d - q).

    Args:
        dq: shape (N,), where N can be any size
        e: shape (N,), where N can be any size
        M: shape (N, M), where N and M can be any size
        Kp: shape (N, M), where N and M can be any size
    """
    # TODO
    return 0.0


def lyapunov_rate(dq: ArrayLike, Kd: NDArray[np.float64]) -> float:
    """dV/dt along the PD + gravity-compensation closed loop (constant q_d).

    Args:
        dq: shape (N,), where N can be any size
        Kd: shape (N, M), where N and M can be any size
    """
    # TODO
    return 0.0


def simulate_V(
    q0: NDArray[np.float64],
    dq0: NDArray[np.float64],
    q_d: NDArray[np.float64],
    Kp: NDArray[np.float64],
    Kd: NDArray[np.float64],
    T: float,
    dt: float,
    model: dict,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Simulate PD + gravity compensation on the arm given by `model`
    (model["M"](q), model["b"](q, dq), model["g"](q)) with semi-implicit Euler:
        tau = Kp (q_d - q) - Kd dq + g(q)
        ddq = M^-1 (tau - b - g);  dq += dt ddq;  q += dt dq
    Return (t, V): arrays of length N + 1, N = round(T / dt); V[0] is the
    initial state, V[k] the state after k steps.

    Args:
        q0: shape (2,)
        dq0: shape (2,)
        q_d: shape (2,)
        Kp: shape (2, 2)
        Kd: shape (2, 2)

    Returns:
        ((1251,), (1251,))
    """
    # TODO
    return np.zeros(1), np.zeros(1)
