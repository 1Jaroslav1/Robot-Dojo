import numpy as np


def gauss_jordan(A):
    """Gauss-Jordan elimination with partial pivoting on [A | I].

    Return (det, inv). Track the determinant as the product of the pivots, with a sign flip per row swap.
    If a pivot satisfies |pivot| <= n * eps * max|A| (eps = np.finfo(float).eps), A is numerically
    singular: return (0.0, None). np.linalg.inv, det and solve are not allowed.
    """
    raise NotImplementedError


def hilbert(n):
    """H[i, j] = 1 / (i + j + 1) for i, j = 0 .. n-1."""
    raise NotImplementedError


def hilbert_inverse_exact(n):
    """Exact inverse of the n x n Hilbert matrix from the integer formula in the statement."""
    raise NotImplementedError


def hilbert_study(ns):
    """For each n in ns return (n, kappa, rel_err): kappa = 2-norm condition number of hilbert(n),
    rel_err = ||X - H^-1||_F / ||H^-1||_F with X from gauss_jordan and H^-1 the exact inverse."""
    raise NotImplementedError
