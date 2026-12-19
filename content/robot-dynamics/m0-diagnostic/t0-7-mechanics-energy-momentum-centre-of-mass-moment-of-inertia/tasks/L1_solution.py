import numpy as np


def center_of_mass(masses, positions):
    m = np.asarray(masses, dtype=float)
    r = np.asarray(positions, dtype=float)
    M = m.sum()
    if not M > 0:
        raise ValueError("total mass must be positive")
    return m @ r / M


def total_momentum(masses, velocities):
    return np.asarray(masses, dtype=float) @ np.asarray(velocities, dtype=float)


def com_velocity(masses, velocities):
    m = np.asarray(masses, dtype=float)
    M = m.sum()
    if not M > 0:
        raise ValueError("total mass must be positive")
    return total_momentum(m, velocities) / M
