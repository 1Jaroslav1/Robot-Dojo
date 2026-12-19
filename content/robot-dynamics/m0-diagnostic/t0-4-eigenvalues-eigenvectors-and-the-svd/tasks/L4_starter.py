import numpy as np


def low_rank(A, k):
    """Best rank-k approximation A_k = U[:, :k] diag(s[:k]) Vt[:k] (np.linalg.svd is fine here). k = 0 gives zeros."""
    raise NotImplementedError


def error_curve(A):
    """For k = 0 .. min(m, n) return (ks, rel2, relF) as arrays:
    rel2[k] = ||A - A_k||_2 / ||A||_2 and relF[k] = ||A - A_k||_F / ||A||_F, measured on the actual residual."""
    raise NotImplementedError


def smallest_rank(A, max_rel_err):
    """Smallest k with ||A - A_k||_2 / ||A||_2 <= max_rel_err, from the singular values only (no residuals)."""
    raise NotImplementedError


def storage_ratio(m, n, k):
    """Numbers stored by a rank-k factorisation (k (m + n + 1)) divided by m n."""
    raise NotImplementedError


def condition_number(A):
    """sigma_max / sigma_min of an (m, n) matrix; np.inf if sigma_min = 0."""
    raise NotImplementedError


def randomized_low_rank(A, k, p=5, q=2, seed=0):
    """Randomized rank-k approximation (Halko, Martinsson, Tropp):
    Omega = rng.normal(size=(n, k + p)); Y = A Omega; q power steps Y = A (A^T Y) with re-orthonormalisation
    (np.linalg.qr) after each product; Q = qr(Y); B = Q^T A; SVD of the small B; keep k terms.
    Return the (m, n) approximation. Use rng = np.random.default_rng(seed). It must not call
    np.linalg.svd on A itself (only on the small (k + p, n) matrix B)."""
    raise NotImplementedError
