import numpy as np


def hover_thrust_per_rotor(m, g=9.81):
    """Thrust of one rotor (N) when a quadrotor of mass m (kg) hovers."""
    return m * g / 4.0


def hover_rotor_speed(m, k, g=9.81):
    """Rotor speed (rad/s) that gives the hover thrust, with f = k * omega**2."""
    return float(np.sqrt(hover_thrust_per_rotor(m, g) / k))
