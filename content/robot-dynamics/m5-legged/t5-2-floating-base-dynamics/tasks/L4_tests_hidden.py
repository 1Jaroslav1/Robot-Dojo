import numpy as np

# ---- provided planar biped model (x-z plane, gravity -z) -------------------
# q = [x, z, theta, aL, bL, aR, bR]; u = dq/dt. Base = torso centre of mass.
BIPED = dict(mb=10.0, Ib=0.4, hip=(0.0, -0.2), l1=0.3, l2=0.3,
             m1=2.0, I1=0.02, m2=1.0, I2=0.01, g=9.81)
S = np.hstack([np.zeros((4, 3)), np.eye(4)])     # selection matrix: tau acts on joints only

def _d(phi):
    return np.array([np.sin(phi), -np.cos(phi)])

def _perp(v):
    return np.array([-v[1], v[0]])

def _rot(th):
    c, s = np.cos(th), np.sin(th)
    return np.array([[c, -s], [s, c]])

def _leg(q, u, leg, P=BIPED):
    """Points of one leg: hip, knee, foot, thigh CoM, shank CoM, with absolute angles and rates."""
    th, a, b = q[2], q[3 + 2 * leg], q[4 + 2 * leg]
    w0, w1, w2 = u[2], u[2] + u[3 + 2 * leg], u[2] + u[3 + 2 * leg] + u[4 + 2 * leg]
    base = q[:2]
    hip = base + _rot(th) @ np.asarray(P["hip"], float)
    knee = hip + P["l1"] * _d(th + a)
    foot = knee + P["l2"] * _d(th + a + b)
    return base, hip, knee, foot, (w0, w1, w2)

def _point_jac(q, u, leg, seg, frac, P=BIPED):
    """Position, Jacobian (2x7) and bias acceleration (dJ/dt u) of a point on segment seg (1 thigh, 2 shank)."""
    base, hip, knee, foot, (w0, w1, w2) = _leg(q, u, leg, P)
    if seg == 1:
        p = hip + frac * (knee - hip)
    else:
        p = knee + frac * (foot - knee)
    J = np.zeros((2, 7))
    J[:, 0:2] = np.eye(2)
    J[:, 2] = _perp(p - base)
    J[:, 3 + 2 * leg] = _perp(p - hip)
    bias = -w0 ** 2 * (hip - base)
    if seg == 1:
        bias = bias - w1 ** 2 * (p - hip)
    else:
        J[:, 4 + 2 * leg] = _perp(p - knee)
        bias = bias - w1 ** 2 * (knee - hip) - w2 ** 2 * (p - knee)
    return p, J, bias

def biped_dynamics(q, u, P=BIPED):
    """M (7x7), b (7,) Coriolis/centrifugal, g (7,) gravity of the floating-base biped:
    M u_dot + b + g = S^T tau + J_c^T lambda."""
    q = np.asarray(q, float); u = np.asarray(u, float)
    M = np.zeros((7, 7)); b = np.zeros(7); g = np.zeros(7)
    M[0, 0] = M[1, 1] = P["mb"]; M[2, 2] = P["Ib"]
    g[1] = P["mb"] * P["g"]
    for leg in (0, 1):
        for seg, m, I in ((1, P["m1"], P["I1"]), (2, P["m2"], P["I2"])):
            p, J, bias = _point_jac(q, u, leg, seg, 0.5, P)
            Jw = np.zeros(7); Jw[2] = 1.0; Jw[3 + 2 * leg] = 1.0
            if seg == 2:
                Jw[4 + 2 * leg] = 1.0
            M += m * J.T @ J + I * np.outer(Jw, Jw)
            b += m * J.T @ bias
            g += m * P["g"] * J[1]
    return M, b, g

def foot_kinematics(q, u, P=BIPED):
    """Feet (2, 2) positions, stacked contact Jacobian J_c (4x7) and dJ_c/dt u (4,), feet L then R."""
    q = np.asarray(q, float); u = np.asarray(u, float)
    ps, Js, bs = zip(*[_point_jac(q, u, leg, 2, 1.0, P) for leg in (0, 1)])
    return np.array(ps), np.vstack(Js), np.concatenate(bs)

def total_mass(P=BIPED):
    return P["mb"] + 2 * (P["m1"] + P["m2"])

def com_position(q, P=BIPED):
    q = np.asarray(q, float); z = np.zeros(7)
    c = P["mb"] * q[:2]
    for leg in (0, 1):
        for seg, m in ((1, P["m1"]), (2, P["m2"])):
            c = c + m * _point_jac(q, z, leg, seg, 0.5, P)[0]
    return c / total_mass(P)
# ---------------------------------------------------------------------------


def _kkt(M, h, S_, tau, Jc, dJu):
    n, k = M.shape[0], Jc.shape[0]
    K = np.block([[M, -Jc.T], [Jc, np.zeros((k, k))]])
    sol = np.linalg.solve(K, np.concatenate([S_.T @ tau - h, -dJu]))
    return sol[:n], sol[n:]

RNG = np.random.default_rng(52)

def _rand_sys(n=9, k=4, na=6):
    A = RNG.normal(size=(n, n)); M = A @ A.T + n * np.eye(n)
    return M, RNG.normal(size=n), np.hstack([np.zeros((na, n - na)), np.eye(na)]), RNG.normal(size=na), RNG.normal(size=(k, n)), RNG.normal(size=k)

def test_projector_properties():
    for k, r in [(4, 4), (6, 3)]:
        Jc = RNG.normal(size=(k, r)) @ RNG.normal(size=(r, 9))
        P = np.asarray(contact_projector(Jc))
        close(P, P.T, 1e-10)
        close(P @ P, P, 1e-10)
        close(Jc @ P, np.zeros_like(Jc), 1e-9)
        close(P @ Jc.T, np.zeros_like(Jc.T), 1e-9)

def test_matches_kkt_random():
    for _ in range(3):
        M, h, S_, tau, Jc, dJu = _rand_sys()
        ud_ref, lam_ref = _kkt(M, h, S_, tau, Jc, dJu)
        ud = np.asarray(constrained_acceleration(M, h, S_, tau, Jc, dJu))
        close(ud, ud_ref, 1e-8)
        close(np.asarray(contact_forces(M, h, S_, tau, Jc, ud)), lam_ref, 1e-7)

def test_matches_kkt_biped():
    q = np.array([0.0, 0.76, 0.05, 0.5, -0.5, -0.5, 0.5]); u = RNG.normal(size=7) * 0.3
    M, b, g = biped_dynamics(q, u)
    _, Jc, dJu = foot_kinematics(q, u)
    tau = np.array([10.0, -20.0, 5.0, 15.0])
    ud_ref, lam_ref = _kkt(M, b + g, S, tau, Jc, dJu)
    ud = np.asarray(constrained_acceleration(M, b + g, S, tau, Jc, dJu))
    close(ud, ud_ref, 1e-8)
    close(Jc @ ud, -dJu, 1e-8)
    close(np.asarray(contact_forces(M, b + g, S, tau, Jc, ud)), lam_ref, 1e-6)
