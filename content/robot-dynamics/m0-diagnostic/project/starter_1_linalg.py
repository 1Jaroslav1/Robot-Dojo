import numpy as np


def skew(w):
    """[w]x for w of shape (3,), or a stack of skew matrices (N, 3, 3) for w of shape (N, 3)."""
    raise NotImplementedError


def unskew(S):
    """Inverse of skew: (3, 3) -> (3,), (N, 3, 3) -> (N, 3). Use the skew-symmetric part of S."""
    raise NotImplementedError


def is_rotation(C, tol=1e-9):
    """True if C is 3x3, max |C^T C - I| <= tol and det C > 0."""
    raise NotImplementedError


def rank(A, tol=None):
    """Number of singular values > tol; default tol = max(m, n) * eps * sigma_max."""
    raise NotImplementedError


def null_space(A, tol=None):
    """Orthonormal basis of the null space of A as columns, shape (n, n - rank)."""
    raise NotImplementedError


def condition_number(A):
    """sigma_max / sigma_min (np.inf if sigma_min == 0)."""
    raise NotImplementedError


def lstsq_fit(A, b, tol=None):
    """Minimum-norm least-squares solution of A x ~ b via the SVD."""
    raise NotImplementedError
