from __future__ import annotations
import numpy as np


def hover_thrust_per_rotor(m: float, g: float = 9.81) -> float:
    """Thrust of one rotor (N) when a quadrotor of mass m (kg) hovers."""
    # TODO: the four rotors share the weight m*g equally
    raise NotImplementedError("hover_thrust_per_rotor")


def hover_rotor_speed(m: float, k: float, g: float = 9.81) -> float:
    """Rotor speed (rad/s) that gives the hover thrust, with f = k * omega**2."""
    # TODO: invert f = k * omega**2
    raise NotImplementedError("hover_rotor_speed")
