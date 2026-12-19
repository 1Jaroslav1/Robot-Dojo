import numpy as np


class CascadedPID:
    """Position PID (outer) -> desired pitch and thrust -> attitude PD (inner), planar x-z quadrotor."""

    def __init__(self, m, J, g=9.81):
        self.m, self.J, self.g = m, J, g
        self.kp, self.kd, self.ki = 12.0, 7.0, 8.0     # outer loop, per axis
        self.kp_th, self.kd_th = 400.0, 40.0            # inner loop
        self.i_lim = 0.5                                 # anti-windup clamp (m s)
        self.i_zone = 0.3                                # integrate only near the target (m)
        self.ix = 0.0
        self.iz = 0.0

    def control(self, state, target, dt):
        x, z, th, xd, zd, thd = state
        ex, ez = target[0] - x, target[1] - z
        if np.hypot(ex, ez) < self.i_zone:
            self.ix = float(np.clip(self.ix + ex * dt, -self.i_lim, self.i_lim))
            self.iz = float(np.clip(self.iz + ez * dt, -self.i_lim, self.i_lim))
        ax = self.kp * ex - self.kd * xd + self.ki * self.ix
        az = self.kp * ez - self.kd * zd + self.ki * self.iz
        th_d = float(np.clip(np.arctan2(ax, self.g + az), -0.6, 0.6))
        T = self.m * np.hypot(ax, self.g + az)
        tau = self.J * (self.kp_th * (th_d - th) - self.kd_th * thd)
        return T, tau
