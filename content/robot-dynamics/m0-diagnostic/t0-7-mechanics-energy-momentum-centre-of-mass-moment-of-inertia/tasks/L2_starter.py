import numpy as np


def rod_inertia_midpoint(m, L, pivot, n):
    """Midpoint-rule estimate of the moment of inertia of a uniform rod (mass m, length L,
    lying on [0, L]) about a perpendicular axis at x = pivot, using n equal slices."""
    raise NotImplementedError


def rod_inertia_center(m, L):
    raise NotImplementedError


def rod_inertia_end(m, L):
    raise NotImplementedError


def parallel_axis(I_cm, m, d):
    """Steiner: inertia about an axis parallel to the CoM axis at distance d."""
    raise NotImplementedError
