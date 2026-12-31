import numpy as np


# ---- provided QP solver (numpy only); do not change ----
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
# ---- end of provided solver ----


def contact_forces(P, W, mu, tol=1e-6):
    """Distribute the wrench W = (F, M) (shape (6,), moment about the world origin) over n
    ground contacts at positions P (shape (n, 3)), all with normal +z.

    Minimise sum ||f_i||^2 subject to sum f_i = F, sum p_i x f_i = M and the friction
    pyramid |f_x| <= mu f_z, |f_y| <= mu f_z (so f_z >= 0).
    Return f with shape (n, 3), or None when no admissible forces exist."""
    P = np.asarray(P, float); W = np.asarray(W, float); n = P.shape[0]
    A = np.zeros((6, 3 * n))
    for i, p in enumerate(P):
        A[:3, 3 * i:3 * i + 3] = np.eye(3)
        A[3:, 3 * i:3 * i + 3] = np.array([[0, -p[2], p[1]], [p[2], 0, -p[0]], [-p[1], p[0], 0]])
    cone = np.array([[1, 0, -mu], [-1, 0, -mu], [0, 1, -mu], [0, -1, -mu], [0, 0, -1.0]])
    C = np.zeros((5 * n, 3 * n))
    for i in range(n):
        C[5 * i:5 * i + 5, 3 * i:3 * i + 3] = cone
    x = solve_qp(2 * np.eye(3 * n), np.zeros(3 * n), A, W, C, np.zeros(5 * n))
    scale = max(1.0, np.abs(W).max())
    if not np.all(np.isfinite(x)) or np.abs(A @ x - W).max() > tol * scale or (C @ x).max() > tol * scale:
        return None
    return x.reshape(n, 3)
