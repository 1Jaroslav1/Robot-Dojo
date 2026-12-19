import numpy as np


def _complete(U, cols, m):
    """Fill the columns of U not in cols with orthonormal vectors (Gram-Schmidt on e_1 .. e_m)."""
    basis = [U[:, j] for j in cols]
    out = U.copy()
    missing = [j for j in range(U.shape[1]) if j not in cols]
    e = 0
    for j in missing:
        while True:
            v = np.zeros(m)
            v[e] = 1.0
            e += 1
            for b in basis:
                v -= (b @ v) * b
            for b in basis:            # second pass for safety
                v -= (b @ v) * b
            nv = np.linalg.norm(v)
            if nv > 1e-8:
                v /= nv
                basis.append(v)
                out[:, j] = v
                break
    return out


def svd_via_eig(A, rtol=1e-7):
    A = np.asarray(A, float)
    m, n = A.shape
    p = min(m, n)
    lam, V = np.linalg.eigh(A.T @ A)
    order = np.argsort(lam)[::-1][:p]
    lam, V = lam[order], V[:, order]
    s = np.sqrt(np.clip(lam, 0.0, None))
    U = np.zeros((m, p))
    good = []
    for i in range(p):
        if s[0] > 0 and s[i] > rtol * s[0]:
            U[:, i] = A @ V[:, i] / s[i]
            good.append(i)
        else:
            s[i] = 0.0
    U = _complete(U, good, m)
    return U, s, V.T


def smallest_sigma_two_ways(A):
    return float(svd_via_eig(A)[1][-1]), float(np.linalg.svd(np.asarray(A, float), compute_uv=False)[-1])
