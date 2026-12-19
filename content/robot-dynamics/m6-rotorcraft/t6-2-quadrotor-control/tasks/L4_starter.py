import numpy as np
from math import factorial


def min_snap(waypoints, durations):
    """Minimum-snap piecewise 7th-order polynomial through waypoints (n+1, d).
    Rest-to-rest (velocity, acceleration, jerk zero at both ends).
    Returns coefficients (n, 8, d): segment i is p(s) = sum_j C[i, j] s^j for s in [0, durations[i]]."""
    # TODO: 8n unknowns per axis. Constraints: 2n waypoint equations, 3 + 3 end conditions,
    #       and continuity of derivatives 1..6 at the n-1 interior knots (= 8n equations).
    raise NotImplementedError("min_snap")


def feedforward_thrust(coeffs, durations, t, m=1.0, g=9.81):
    """Differential flatness: thrust m * |a(t) + g e_z| along the flat trajectory (3D coeffs)."""
    # TODO: find the segment of t, evaluate the second derivative there
    raise NotImplementedError("feedforward_thrust")
