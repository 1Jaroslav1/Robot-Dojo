from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray
from math import factorial


def min_snap(waypoints: NDArray[np.float64], durations: ArrayLike) -> NDArray[np.float64]:
    """Minimum-snap piecewise 7th-order polynomial through waypoints (n+1, d).
    Rest-to-rest (velocity, acceleration, jerk zero at both ends).
    Returns coefficients (n, 8, d): segment i is p(s) = sum_j C[i, j] s^j for s in [0, durations[i]].

    Args:
        waypoints: shape (N, M), where N and M can be any size
        durations: shape (N,), where N can be any size

    Returns:
        shape (N, 8, M), where N and M can be any size
    """
    # TODO: 8n unknowns per axis. Constraints: 2n waypoint equations, 3 + 3 end conditions,
    #       and continuity of derivatives 1..6 at the n-1 interior knots (= 8n equations).
    raise NotImplementedError("min_snap")


def feedforward_thrust(
    coeffs: NDArray[np.float64],
    durations: NDArray[np.float64],
    t: float,
    m: float = 1.0,
    g: float = 9.81,
) -> float:
    """Differential flatness: thrust m * |a(t) + g e_z| along the flat trajectory (3D coeffs).

    Args:
        coeffs: shape (4, 8, 3)
        durations: shape (4,)
    """
    # TODO: find the segment of t, evaluate the second derivative there
    raise NotImplementedError("feedforward_thrust")
