import numpy as np


def E_zyx(chi):
    """omega = E(chi) chi_dot for ZYX Euler angles chi = (z, y, x)."""
    # TODO
    raise NotImplementedError


def zyx_is_singular(chi, tol=1e-6):
    # TODO
    raise NotImplementedError


def analytic_jacobian_zyx(J, chi):
    """[J_P; E^-1 J_R]; raise ValueError at a representation singularity."""
    # TODO
    raise NotImplementedError


SINGULAR_PITCHES = []  # TODO
