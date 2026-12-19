import numpy as np


def box_inertia(m, a, b, c):
    """Inertia of a solid box (sides a, b, c along x, y, z) about its centre, in its own frame."""
    raise NotImplementedError


def cylinder_inertia(m, r, h):
    """Inertia of a solid cylinder (radius r, height h, axis along z) about its centre."""
    raise NotImplementedError


def composite(parts):
    """parts: list of {"m", "I" (about own CoM, own frame), "C" (own -> body), "p" (CoM in body frame)}.
    Returns (m_total, com (3,), I_com (3, 3)) with I_com about the composite centre of mass, body axes."""
    raise NotImplementedError


def principal(I):
    """(moments ascending (3,), axes (3, 3) as columns, right-handed: det = +1)."""
    raise NotImplementedError


def inertia_about(I_com, m, com, point):
    """Inertia about another point (parallel-axis theorem in 3D)."""
    raise NotImplementedError


def kinetic_energy(m, I_com, v_com, omega):
    """Kinetic energy of a rigid body: translation of the CoM + rotation about it."""
    raise NotImplementedError
