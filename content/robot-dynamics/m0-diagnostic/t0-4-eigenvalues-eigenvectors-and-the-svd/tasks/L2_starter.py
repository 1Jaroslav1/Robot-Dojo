import numpy as np


def power_iteration(A, tol=1e-10, max_iter=10000, seed=0):
    """Dominant eigenpair (largest |lambda|) of a symmetric matrix A.
    Start from np.random.default_rng(seed).normal(size=n), normalise, repeat v <- A v / |A v|,
    lambda = v^T A v (Rayleigh quotient). Stop when ||A v - lambda v|| <= tol * max(1, |lambda|).
    Return (lam, v, iterations) with |v| = 1. Raise RuntimeError if max_iter is reached.
    np.linalg.eig/eigh/eigvals/eigvalsh/svd are not allowed."""
    raise NotImplementedError


def top_k_eigs(A, k, tol=1e-10, max_iter=10000, seed=0):
    """The k eigenpairs of largest |lambda| of a symmetric A by deflation A <- A - lam v v^T.
    Return (lams, V): lams ordered by decreasing |lambda|, eigenvectors as columns of V (n, k)."""
    raise NotImplementedError


def sigma_max(J, tol=1e-12, max_iter=10000, seed=0):
    """Largest singular value of any (m, n) matrix J, by power iteration on J^T J."""
    raise NotImplementedError
