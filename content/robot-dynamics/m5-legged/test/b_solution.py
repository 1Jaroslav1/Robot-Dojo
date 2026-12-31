import numpy as np

# ---- provided: small dense QP solver (numpy only) ----
def solve_qp(H, f, A_eq=None, b_eq=None, A_in=None, b_in=None, iters=60, tol=1e-9):
    """Small dense convex QP (numpy only, primal-dual interior point).

    minimise   1/2 x^T H x + f^T x
    subject to A_eq x = b_eq,   A_in x <= b_in
    Returns x (numpy array). H must be positive semi-definite (add a tiny
    regulariser yourself if it is singular on the feasible set).
    """
    import numpy as np
    H = np.asarray(H, float); f = np.asarray(f, float).ravel(); n = f.size
    A_eq = np.zeros((0, n)) if A_eq is None else np.atleast_2d(np.asarray(A_eq, float))
    b_eq = np.zeros(0) if b_eq is None else np.asarray(b_eq, float).ravel()
    A_in = np.zeros((0, n)) if A_in is None else np.atleast_2d(np.asarray(A_in, float))
    b_in = np.zeros(0) if b_in is None else np.asarray(b_in, float).ravel()
    me, mi = A_eq.shape[0], A_in.shape[0]
    x = np.zeros(n); y = np.zeros(me)
    s = np.maximum(b_in - A_in @ x, 1.0); z = np.ones(mi)
    for _ in range(iters):
        rd = H @ x + f + A_eq.T @ y + A_in.T @ z
        rp = A_eq @ x - b_eq
        ri = A_in @ x + s - b_in
        mu = s @ z / mi if mi else 0.0
        if max(np.abs(rd).max(initial=0), np.abs(rp).max(initial=0), np.abs(ri).max(initial=0)) < tol and mu < tol:
            break
        def step(sigma_mu, ds_dz_corr):
            rc = s * z - sigma_mu + ds_dz_corr
            W = z / s
            K = H + A_in.T @ (W[:, None] * A_in)
            rhs1 = -(rd + A_in.T @ ((z * ri - rc) / s))
            KKT = np.block([[K, A_eq.T], [A_eq, np.zeros((me, me))]]) if me else K
            KKT = KKT + 1e-12 * np.eye(KKT.shape[0])
            rhs = np.concatenate([rhs1, -rp]) if me else rhs1
            try:
                sol = np.linalg.solve(KKT, rhs)
            except np.linalg.LinAlgError:  # exactly singular near convergence
                sol = np.linalg.lstsq(KKT, rhs, rcond=None)[0]
            dx, dy = sol[:n], sol[n:]
            ds = -ri - A_in @ dx
            dz = -(rc + z * ds) / s
            return dx, dy, ds, dz
        def maxstep(v, dv):
            neg = dv < 0
            return min(1.0, float(np.min(-v[neg] / dv[neg]))) if np.any(neg) else 1.0
        dx, dy, ds, dz = step(0.0, 0.0)
        if mi:
            a = min(maxstep(s, ds), maxstep(z, dz))
            mu_aff = (s + a * ds) @ (z + a * dz) / mi
            sigma = (mu_aff / mu) ** 3 if mu > 0 else 0.0
            dx, dy, ds, dz = step(sigma * mu, ds * dz)
            a = 0.99 * min(maxstep(s, ds), maxstep(z, dz))
        else:
            a = 1.0
        x = x + a * dx; y = y + a * dy; s = s + a * ds; z = z + a * dz
    return x
# -----------------------------------------------------


def _problem(feet, normals, com, mu, fmax):
    P = np.asarray(feet, float); N = np.asarray(normals, float); c = np.asarray(com, float)
    k = len(P)
    A = np.zeros((3, 2 * k)); rows, rhs = [], []
    for i in range(k):
        r = P[i] - c
        n = N[i] / np.linalg.norm(N[i]); t = np.array([n[1], -n[0]])
        A[0:2, 2 * i:2 * i + 2] = np.eye(2)
        A[2, 2 * i:2 * i + 2] = [-r[1], r[0]]
        for row, b in ((-n, 0.0), (n, fmax), (t - mu * n, 0.0), (-t - mu * n, 0.0)):
            full = np.zeros(2 * k); full[2 * i:2 * i + 2] = row
            rows.append(full); rhs.append(b)
    return A, np.array(rows), np.array(rhs)


def distribute_wrench(feet, normals, com, wrench, mu, fmax):
    """(k, 2) optimal foot forces, or None when the wrench cannot be produced."""
    A, G, h = _problem(feet, normals, com, mu, fmax)
    W = np.asarray(wrench, float)
    n = A.shape[1]
    # feasibility: minimise |s|^2 with A f + s = W
    Hs = np.diag(np.concatenate([1e-8 * np.ones(n), np.ones(3)]))
    x = solve_qp(Hs, np.zeros(n + 3), np.hstack([A, np.eye(3)]), W, np.hstack([G, np.zeros((len(G), 3))]), h)
    if np.linalg.norm(x[n:]) > 1e-4 * max(1.0, np.linalg.norm(W)):
        return None
    f = solve_qp(np.eye(n), np.zeros(n), A, W, G, h)
    return f.reshape(-1, 2)
