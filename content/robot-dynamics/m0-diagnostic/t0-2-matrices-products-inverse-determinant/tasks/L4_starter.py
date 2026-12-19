import numpy as np


def cgs_qr(A):
    """Classical Gram-Schmidt: thin QR of an (m, n) matrix with m >= n.
    Return Q (m, n) with orthonormal columns and upper-triangular R (n, n) with R[j, j] > 0.
    Raise ValueError if a column is (numerically) dependent on the previous ones. np.linalg.qr is not allowed."""
    raise NotImplementedError


def mgs_qr(A):
    """Modified Gram-Schmidt: same contract as cgs_qr, but each new direction is removed from all
    remaining columns immediately."""
    raise NotImplementedError


def orthogonality_loss(Q):
    """||Q^T Q - I||_F."""
    raise NotImplementedError


def loss_study(kappas, m=40, n=10, seed=0):
    """For each kappa build A = U diag(logspace(0, -log10(kappa), n)) V^T with random orthonormal U (m, n)
    and V (n, n) from np.random.default_rng(seed) (draw U then V for each kappa, in order, with
    np.linalg.qr(rng.normal(size=...))[0]) and return a list of (kappa, loss_cgs, loss_mgs)."""
    raise NotImplementedError
