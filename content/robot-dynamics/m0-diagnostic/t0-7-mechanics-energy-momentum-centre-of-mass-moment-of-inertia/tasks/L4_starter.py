import numpy as np


def box_inertia(m, a, b, c):
    """3x3 inertia tensor of a solid box (sides a, b, c along its own x, y, z) about its CoM."""
    raise NotImplementedError


def cylinder_inertia(m, r, h):
    """3x3 inertia tensor of a solid cylinder (radius r, height h, axis = own z) about its CoM."""
    raise NotImplementedError


def rotate_inertia(I, C):
    """Express a tensor given in a part frame in the body frame; C maps part -> body coordinates."""
    raise NotImplementedError


def parallel_axis_3d(I_c, m, d):
    """3D Steiner: tensor about a point displaced by -d from the CoM (d = CoM - point)."""
    raise NotImplementedError


def composite_inertia(parts):
    """parts: list of dicts with keys "m", "I", "C", "p". Return (m_total, com, I_about_com)."""
    raise NotImplementedError


def mc_inertia_box(m, dims, C, p, n, rng):
    """Monte-Carlo inertia tensor about the body origin of a solid box (sides dims, orientation C,
    centre p), using n uniform samples drawn from rng."""
    raise NotImplementedError
