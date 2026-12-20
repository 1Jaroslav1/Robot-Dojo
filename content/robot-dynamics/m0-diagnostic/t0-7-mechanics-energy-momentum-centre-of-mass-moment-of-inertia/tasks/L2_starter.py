from __future__ import annotations
import numpy as np


def rod_inertia_midpoint(m: float, L: float, pivot: float, n: int) -> float:
    """Midpoint-rule estimate of the moment of inertia of a uniform rod (mass m, length L,
    lying on [0, L]) about a perpendicular axis at x = pivot, using n equal slices."""
    raise NotImplementedError


def rod_inertia_center(m: float, L: float) -> float:
    raise NotImplementedError


def rod_inertia_end(m: float, L: float) -> float:
    raise NotImplementedError


def parallel_axis(I_cm: float, m: float, d: float) -> float:
    """Steiner: inertia about an axis parallel to the CoM axis at distance d."""
    raise NotImplementedError
