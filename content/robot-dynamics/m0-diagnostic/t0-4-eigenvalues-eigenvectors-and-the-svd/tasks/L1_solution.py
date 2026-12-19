import numpy as np


def eig_sym2(A):
    A = np.asarray(A, float)
    a, b, d = A[0, 0], 0.5 * (A[0, 1] + A[1, 0]), A[1, 1]
    m = 0.5 * (a + d)
    r = np.hypot(0.5 * (a - d), b)
    lams = np.array([m - r, m + r])
    if r == 0.0:
        return lams, np.eye(2)
    # eigenvector of the larger eigenvalue: angle theta with tan(2 theta) = 2b / (a - d)
    th = 0.5 * np.arctan2(2.0 * b, a - d)
    v2 = np.array([np.cos(th), np.sin(th)])
    v1 = np.array([-np.sin(th), np.cos(th)])
    return lams, np.column_stack([v1, v2])


def eigvals2(A):
    A = np.asarray(A, float)
    tr = A[0, 0] + A[1, 1]
    det = A[0, 0] * A[1, 1] - A[0, 1] * A[1, 0]
    disc = complex(tr * tr / 4.0 - det)
    root = np.sqrt(disc)
    lams = np.array([tr / 2.0 - root, tr / 2.0 + root], dtype=complex)
    return np.array(sorted(lams, key=lambda z: (z.real, z.imag)))


def is_pos_def(A):
    A = np.asarray(A, float)
    if A.shape[0] != A.shape[1] or not np.allclose(A, A.T, atol=1e-12 * max(1.0, np.max(np.abs(A)))):
        raise ValueError("A must be symmetric")
    lam = np.linalg.eigvalsh(A)
    by_eig = bool(lam[0] > 1e-12 * max(1.0, np.max(np.abs(lam))))
    try:
        np.linalg.cholesky(A)
        by_chol = True
    except np.linalg.LinAlgError:
        by_chol = False
    s = max(1.0, float(np.max(np.abs(A))))
    by_min = all(np.linalg.det(A[:k, :k]) > 1e-12 * s ** k for k in range(1, A.shape[0] + 1))
    return by_eig, by_chol, bool(by_min)
