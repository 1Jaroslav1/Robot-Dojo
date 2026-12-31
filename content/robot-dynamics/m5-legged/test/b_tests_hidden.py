import numpy as np

# ---- provided: small dense QP solver (numpy only) ----
def _ref_qp(H, f, A_eq=None, b_eq=None, A_in=None, b_in=None, iters=60, tol=1e-9):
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


FEET = np.array([[0.32, 0.05], [-0.28, -0.04], [0.05, 0.10]])
NORMALS = np.array([[-0.26, 0.97], [0.17, 0.98], [0.0, 1.0]])
COM = np.array([0.02, 0.5])

def _mats(feet, normals, com, mu, fmax):
    k = len(feet); A = np.zeros((3, 2 * k)); G = []; h = []
    for i in range(k):
        r = feet[i] - com; n = normals[i] / np.linalg.norm(normals[i]); t = np.array([n[1], -n[0]])
        A[0:2, 2 * i:2 * i + 2] = np.eye(2); A[2, 2 * i:2 * i + 2] = [-r[1], r[0]]
        for row, b in ((-n, 0), (n, fmax), (t - mu * n, 0), (-t - mu * n, 0)):
            g_ = np.zeros(2 * k); g_[2 * i:2 * i + 2] = row; G.append(g_); h.append(b)
    return A, np.array(G), np.array(h, float)

def _check(F, wrench, mu, fmax):
    F = np.asarray(F, float)
    A, G, h = _mats(FEET, NORMALS, COM, mu, fmax)
    assert F.shape == (3, 2), f"shape {F.shape}"
    close(A @ F.ravel(), wrench, 1e-5)
    assert np.max(G @ F.ravel() - h) <= 1e-5, "friction cone or force limit violated"
    x = _ref_qp(np.eye(6), np.zeros(6), A, wrench, G, h)
    close(np.sum(F ** 2), np.sum(x ** 2), 1e-3 * max(1.0, np.sum(x ** 2)))

def test_hold_weight():
    W = np.array([0.0, 30 * 9.81, 0.0])
    _check(distribute_wrench(FEET, NORMALS, COM, W, 0.6, 400.0), W, 0.6, 400.0)

def test_push_and_moment():
    W = np.array([60.0, 30 * 9.81, 8.0])
    _check(distribute_wrench(FEET, NORMALS, COM, W, 0.5, 400.0), W, 0.5, 400.0)

def test_active_force_limit():
    W = np.array([0.0, 60 * 9.81, 0.0])
    F = distribute_wrench(FEET, NORMALS, COM, W, 0.8, 250.0)
    assert F is not None
    _check(F, W, 0.8, 250.0)

def test_infeasible_returns_none():
    W = np.array([200.0, 30 * 9.81, 0.0])
    assert distribute_wrench(FEET, NORMALS, COM, W, 0.2, 400.0) is None
