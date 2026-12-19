import numpy as np


def svd_via_eig(A, rtol=1e-7):
    """Thin SVD of any real (m, n) matrix from the eigen-decomposition of A^T A (np.linalg.eigh).

    With p = min(m, n) return (U, s, Vt): U (m, p) and Vt (p, n) with orthonormal columns / rows,
    s (p,) non-negative and descending, and A = U @ diag(s) @ Vt.
    sigma_i = sqrt(max(lambda_i, 0)); u_i = A v_i / sigma_i when sigma_i > rtol * sigma_1, otherwise
    set sigma_i = 0 and complete U with any orthonormal vectors. The default rtol = 1e-7 is about
    sqrt(eps): eigenvalues of A^T A carry an absolute error of about eps * sigma_1^2, so singular values
    below sqrt(eps) * sigma_1 cannot be told apart from zero on this route. np.linalg.svd is not allowed."""
    raise NotImplementedError


def smallest_sigma_two_ways(A):
    """Return (via_eig, via_svd): the smallest singular value from your svd_via_eig and from np.linalg.svd."""
    raise NotImplementedError
