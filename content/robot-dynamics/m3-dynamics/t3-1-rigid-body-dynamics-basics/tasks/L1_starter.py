import numpy as np


def rod_end(m, L):
    """Inertia of a thin rod about one end (perpendicular axis)."""
    # TODO: integrate r^2 dm from 0 to L
    return 0.0


def box_com(m, a, b, c):
    """3x3 inertia of a solid box (sides a, b, c along x, y, z) about its COM."""
    # TODO
    return np.zeros((3, 3))


def cylinder_com(m, r, h):
    """3x3 inertia of a solid cylinder (axis z) about its COM."""
    # TODO
    return np.zeros((3, 3))
