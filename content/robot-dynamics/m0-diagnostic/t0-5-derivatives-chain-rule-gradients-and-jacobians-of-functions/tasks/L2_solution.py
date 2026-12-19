import numpy as np


def polar_to_cartesian(p):
    """p = (r, phi) -> (x, y) = (r cos phi, r sin phi)."""
    r, phi = p
    return np.array([r * np.cos(phi), r * np.sin(phi)])


def jac_polar(r, phi):
    """Analytic 2x2 Jacobian d(x, y)/d(r, phi), written by hand."""
    c, s = np.cos(phi), np.sin(phi)
    return np.array([[c, -r * s],
                     [s, r * c]])


def central_diff_jacobian(f, x, h=1e-6):
    """Jacobian of f: R^n -> R^m at x by central differences, shape (m, n)."""
    x = np.asarray(x, dtype=float)
    cols = []
    for j in range(x.size):
        e = np.zeros_like(x)
        e[j] = h
        cols.append((np.asarray(f(x + e), float) - np.asarray(f(x - e), float)) / (2 * h))
    return np.column_stack(cols)
