import numpy as np


def polar_to_cartesian(p):
    """p = (r, phi) -> (x, y) = (r cos phi, r sin phi)."""
    r, phi = p
    return np.array([r * np.cos(phi), r * np.sin(phi)])


def jac_polar(r, phi):
    """Analytic 2x2 Jacobian d(x, y)/d(r, phi), written by hand."""
    raise NotImplementedError


def central_diff_jacobian(f, x, h=1e-6):
    """Jacobian of f: R^n -> R^m at x by central differences, shape (m, n)."""
    raise NotImplementedError
