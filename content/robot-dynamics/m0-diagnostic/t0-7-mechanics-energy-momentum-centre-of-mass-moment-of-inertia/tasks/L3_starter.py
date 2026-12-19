import numpy as np


def bottom_speed(l, theta0, g=9.81):
    """Speed of a point-mass pendulum at the bottom after release from rest at theta0 (rad)."""
    raise NotImplementedError


def bottom_tension(m, l, theta0, g=9.81):
    """Rod tension at the bottom of the swing."""
    raise NotImplementedError


def simulate_pendulum(l, theta0, g, dt, t_end):
    """RK4 for theta_ddot = -(g/l) sin(theta), released from rest.
    Return (t, theta, omega), each of shape (n+1,), n = round(t_end/dt)."""
    raise NotImplementedError


def measure_bottom(m, l, theta0, g=9.81, dt=1e-3):
    """Simulate until theta first crosses 0, interpolate, return (speed, tension)."""
    raise NotImplementedError


def double_pendulum_energy(state, m1, m2, l1, l2, g=9.81):
    """state = (theta1, theta2, omega1, omega2), angles from the downward vertical,
    point masses, V = 0 at the pivot height. Return T + V."""
    raise NotImplementedError
