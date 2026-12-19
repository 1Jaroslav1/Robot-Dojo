import numpy as np


def center_of_mass(masses, positions):
    """masses: (N,), positions: (N, d). Return the centre of mass, shape (d,).
    Raise ValueError if the total mass is not positive."""
    raise NotImplementedError


def total_momentum(masses, velocities):
    """Total linear momentum sum_i m_i v_i, shape (d,)."""
    raise NotImplementedError


def com_velocity(masses, velocities):
    """Velocity of the centre of mass, shape (d,)."""
    raise NotImplementedError
