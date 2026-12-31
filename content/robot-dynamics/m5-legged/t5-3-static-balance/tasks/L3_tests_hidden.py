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

FEET = np.array([[0.3, 0.15, 0], [0.3, -0.15, 0], [-0.3, 0.15, 0], [-0.3, -0.15, 0]])

def _sk(v):
    return np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])

def _check(F, feet, com, mass, mu):
    F = np.asarray(F, float)
    assert F.shape == (4, 3), f"shape {F.shape}"
    close(F.sum(0), [0, 0, mass * 9.81], 1e-6)
    close(sum(_sk(feet[i] - com) @ F[i] for i in range(4)), np.zeros(3), 1e-6)
    assert F[:, 2].min() >= -1e-6, "negative normal force"
    assert np.max(np.abs(F[:, :2]) - mu * F[:, 2:3]) <= 1e-6, f"outside the friction pyramid: {F.tolist()}"

def _ref(feet, com, mass, mu):
    A = np.zeros((6, 12)); rows = []
    for i in range(4):
        A[0:3, 3 * i:3 * i + 3] = np.eye(3); A[3:6, 3 * i:3 * i + 3] = _sk(feet[i] - com)
        for ax in (0, 1):
            for s in (1, -1):
                r = np.zeros(12); r[3 * i + ax] = s; r[3 * i + 2] = -mu; rows.append(r)
        r = np.zeros(12); r[3 * i + 2] = -1; rows.append(r)
    x = _ref_qp(np.eye(12), np.zeros(12), A, [0, 0, mass * 9.81, 0, 0, 0], np.array(rows), np.zeros(len(rows)))
    return x.reshape(4, 3)

def test_level_stance_optimal():
    com = np.array([0.05, -0.02, 0.45])
    F = np.asarray(contact_forces_qp(FEET, com, 12.0, 0.6), float)
    _check(F, FEET, com, 12.0, 0.6)
    close(np.sum(F ** 2), np.sum(_ref(FEET, com, 12.0, 0.6) ** 2), 1e-4)

def test_uneven_feet_low_friction():
    feet = np.array([[0.35, 0.12, 0.10], [0.28, -0.17, -0.02], [-0.30, 0.16, 0.05], [-0.25, -0.14, -0.08]])
    com = np.array([0.04, 0.02, 0.5])
    # unconstrained least squares would need |fx| > mu fz here
    A = np.zeros((6, 12))
    for i in range(4):
        A[0:3, 3 * i:3 * i + 3] = np.eye(3); A[3:6, 3 * i:3 * i + 3] = _sk(feet[i] - com)
    ls = (np.linalg.pinv(A) @ np.array([0, 0, 20 * 9.81, 0, 0, 0])).reshape(4, 3)
    assert np.max(np.abs(ls[:, :2]) - 0.05 * ls[:, 2:3]) > 1e-3
    F = np.asarray(contact_forces_qp(feet, com, 20.0, 0.05), float)
    _check(F, feet, com, 20.0, 0.05)
    close(np.sum(F ** 2), np.sum(_ref(feet, com, 20.0, 0.05) ** 2), 1e-3)
    close(F, _ref(feet, com, 20.0, 0.05), 1e-4)
