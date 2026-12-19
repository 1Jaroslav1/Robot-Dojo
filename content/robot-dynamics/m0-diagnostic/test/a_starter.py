import numpy as np


def null_space(A, tol=None):
    """Orthonormal null-space basis of A (columns), shape (n, n - rank), via the SVD.
    Singular values <= tol count as zero; default tol = max(m, n) * eps * sigma_max."""
    raise NotImplementedError


def jacobian_3r(q, L):
    """2x3 position Jacobian d(x, y)/dq of a planar 3R arm with link lengths L."""
    raise NotImplementedError


def self_motion(q, L, tol=None):
    """Joint directions that do not move the hand: null_space(jacobian_3r(q, L), tol)."""
    raise NotImplementedError
