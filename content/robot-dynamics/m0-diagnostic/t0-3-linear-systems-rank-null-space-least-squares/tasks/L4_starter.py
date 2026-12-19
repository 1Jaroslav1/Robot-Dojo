import numpy as np


def pinv_svd(A, rtol=1e-10):
    """Pseudo-inverse from np.linalg.svd: invert only singular values sigma_i > rtol * sigma_max,
    treat the rest as zero. np.linalg.pinv and lstsq are not allowed."""
    raise NotImplementedError


def min_norm_solution(A, b, rtol=1e-10):
    """x = A^+ b: the shortest x that minimises ||A x - b||."""
    raise NotImplementedError


def null_projector(A, rtol=1e-10):
    """P = I - A^+ A, the orthogonal projector onto the null space of A."""
    raise NotImplementedError


def closest_solution(A, b, x_pref, rtol=1e-10):
    """Among all x with A x = b, the one closest to x_pref: x = A^+ b + (I - A^+ A) x_pref."""
    raise NotImplementedError


def weighted_secondary(A, b, c, w, rtol=1e-10):
    """Minimise sum_i w_i (x_i - c_i)^2 (all w_i > 0) subject to A x = b.
    Write x = x0 + Z y with x0 = A^+ b and Z an orthonormal null-space basis (from the SVD) and
    solve the small problem in y."""
    raise NotImplementedError
