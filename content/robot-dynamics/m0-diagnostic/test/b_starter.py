import numpy as np


def pendulum_rhs(t, s, m, l, g, c):
    """s = (theta, omega, W). theta_dd = -(g/l) sin(theta) - c omega / (m l^2); W_dot = c omega^2 (power lost in the damper)."""
    raise NotImplementedError


def rk4(f, s0, t_end, n):
    """n classic RK4 steps from t = 0 to t_end; return the final state."""
    raise NotImplementedError


def energy(theta, omega, m, l, g):
    """Kinetic + potential energy, V = 0 at the bottom (theta = 0)."""
    raise NotImplementedError


def energy_rate(s, m, l, g, c):
    """dE/dt along the motion, from the chain rule: dE/dtheta * theta_dot + dE/domega * omega_dot."""
    raise NotImplementedError


def energy_at(t_end, n, theta0, omega0, m, l, g, c):
    """Energy at t_end after integrating with n RK4 steps."""
    raise NotImplementedError


def observed_order(t_end, n, theta0, omega0, m, l, g, c):
    """log2(|E_n - E_2n| / |E_2n - E_4n|), the order seen in the energy without an exact solution."""
    raise NotImplementedError
