import numpy as np


def E_zyx(chi):
    """3x3 matrix with omega_I = E_zyx(chi) @ chi_dot, chi = (z, y, x)."""
    raise NotImplementedError


def euler_rates(chi, omega_I):
    """chi_dot such that E_zyx(chi) @ chi_dot = omega_I."""
    raise NotImplementedError


def is_singular_zyx(chi, tol=1e-6):
    """True when E_zyx(chi) loses rank."""
    return False
