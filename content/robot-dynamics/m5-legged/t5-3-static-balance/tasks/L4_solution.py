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


def _skew(v):
    return np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])


def can_stand(alpha, mu, feet, com, mass, g=9.81):
    """True when static balance on a slope of angle alpha (rad) is possible."""
    P = np.asarray(feet, float); c = np.asarray(com, float); n = len(P)
    A = np.zeros((6, 3 * n))
    rows = []
    for i in range(n):
        A[0:3, 3 * i:3 * i + 3] = np.eye(3)
        A[3:6, 3 * i:3 * i + 3] = _skew(P[i] - c)
        for ax in (0, 1):
            for sgn in (1.0, -1.0):
                r = np.zeros(3 * n + 6); r[3 * i + ax] = sgn; r[3 * i + 2] = -mu; rows.append(r)
        r = np.zeros(3 * n + 6); r[3 * i + 2] = -1.0; rows.append(r)
    b = mass * g * np.array([np.sin(alpha), 0, np.cos(alpha), 0, 0, 0])
    H = np.diag(np.concatenate([1e-8 * np.ones(3 * n), np.ones(6)]))
    x = solve_qp(H, np.zeros(3 * n + 6), np.hstack([A, np.eye(6)]), b, np.array(rows), np.zeros(len(rows)))
    return bool(np.linalg.norm(x[3 * n:]) < 1e-4 * mass * g)


def max_slope(mu, feet, com, mass):
    """Largest feasible slope angle (rad), by bisection on can_stand."""
    lo, hi = 0.0, np.pi / 2 - 1e-6
    while hi - lo > 2e-5:
        mid = 0.5 * (lo + hi)
        if can_stand(mid, mu, feet, com, mass):
            lo = mid
        else:
            hi = mid
    return lo
