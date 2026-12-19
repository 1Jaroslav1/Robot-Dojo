import numpy as np


class CascadedPID:
    """Position PID (outer) -> desired pitch and thrust -> attitude PD (inner), planar x-z quadrotor."""

    def __init__(self, m, J, g=9.81):
        self.m, self.J, self.g = m, J, g
        # TODO: choose gains; the inner loop must be roughly 5-10x faster than the outer loop
        # TODO: integrator states for x and z (with anti-windup)

    def control(self, state, target, dt):
        """state = (x, z, theta, xd, zd, thetad); target = (x_ref, z_ref). Returns (T, tau)."""
        # TODO 1: outer PID -> desired accelerations ax, az
        # TODO 2: theta_d = atan2(ax, g + az) (clip it), T = m * |(ax, g + az)|
        # TODO 3: inner PD on theta -> tau
        raise NotImplementedError("CascadedPID.control")
