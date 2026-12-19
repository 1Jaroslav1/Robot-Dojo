import numpy as np


def rref(A, tol=None):
    """Reduced row echelon form by Gauss-Jordan elimination with partial pivoting.
    Return (R, pivots): R has the shape of A, pivots is the list of pivot column indices.
    A candidate pivot with |value| <= tol counts as zero; default tol = max(m, n) * eps * max|A|."""
    raise NotImplementedError


def rank(A, tol=None):
    """Number of pivots of rref(A, tol)."""
    raise NotImplementedError


def null_space_basis(A, tol=None):
    """Special solutions: one column per free variable, with a 1 in that free variable, 0 in the
    other free variables and the pivot variables solved from R. Shape (n, n - rank)."""
    raise NotImplementedError


def column_space_basis(A, tol=None):
    """The pivot columns of the ORIGINAL A, shape (m, rank)."""
    raise NotImplementedError
