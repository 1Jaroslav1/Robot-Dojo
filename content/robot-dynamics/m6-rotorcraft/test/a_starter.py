import numpy as np


def mixer(L, k, b):
    """4x4 M with [T, tau_x, tau_y, tau_z] = M @ omega**2 (X configuration, see statement)."""
    # TODO
    raise NotImplementedError("mixer")


def rotor_speeds(wrench, L, k, b):
    """Rotor speeds (rad/s, non-negative) that produce the wrench."""
    # TODO: solve for omega**2, then take the square root
    raise NotImplementedError("rotor_speeds")
