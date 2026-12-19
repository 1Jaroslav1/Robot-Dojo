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


def _ang_mom(q, u, P=BIPED):
    """Angular momentum about the CoM (scalar, x-z plane, counter-clockwise positive)."""
    q = np.asarray(q, float); u = np.asarray(u, float)
    c = com_position(q, P)
    def cr(r, v):
        return r[0] * v[1] - r[1] * v[0]
    L = cr(q[:2] - c, u[:2]) * P["mb"] + P["Ib"] * u[2]
    for leg in (0, 1):
        for seg, m, I in ((1, P["m1"], P["I1"]), (2, P["m2"], P["I2"])):
            p, J, _ = _point_jac(q, u, leg, seg, 0.5, P)
            w_ = u[2] + u[3 + 2 * leg] + (u[4 + 2 * leg] if seg == 2 else 0.0)
            L += m * cr(p - c, J @ u) + I * w_
    return L

def _com_vel(q, u, P=BIPED):
    M, _, _ = biped_dynamics(q, u, P)
    return (M[:2] @ u) / total_mass(P)

Q0 = np.array([0.0, 1.0, 0.1, 0.4, -0.6, -0.3, 0.5])
U0 = np.array([0.5, 1.0, 2.0, 3.0, -2.0, -1.0, 4.0])

_RUN = {}

def _fall():
    if "r" not in _RUN:
        _RUN["r"] = simulate(Q0, U0, 0.5, 1e-3)
    return _RUN["r"]

def test_one_step_with_torque():
    tau = np.array([1.0, -2.0, 0.5, 3.0])
    q1, u1 = step(Q0, U0, tau, 2e-3)
    M, b, g = biped_dynamics(Q0, U0)
    u_ref = U0 + 2e-3 * np.linalg.solve(M, S.T @ tau - b - g)
    close(u1, u_ref, 1e-9)
    close(q1, Q0 + 2e-3 * u_ref, 1e-9)

def test_shapes():
    qs, us = _fall()
    assert np.shape(qs) == (501, 7) and np.shape(us) == (501, 7), (np.shape(qs), np.shape(us))
    close(qs[0], Q0, 0)

def test_com_parabola():
    qs, us = _fall()
    c0 = com_position(Q0); v0 = _com_vel(Q0, U0)
    for k in (100, 250, 500):
        t = k * 1e-3
        c = com_position(qs[k])
        close(c[1], c0[1] + v0[1] * t - 0.5 * 9.81 * t * t, 3e-3)
        close(c[0], c0[0] + v0[0] * t, 3e-3)

def test_angular_momentum_conserved():
    qs, us = _fall()
    L0 = _ang_mom(qs[0], us[0])
    Ls = np.array([_ang_mom(qs[k], us[k]) for k in range(0, 501, 50)])
    assert np.max(np.abs(Ls - L0)) <= 0.01 * abs(L0), f"L drifts from {L0:.4f} to {Ls.tolist()}"

def test_internal_torques_do_not_move_com():
    kick = lambda t, q, u: np.array([5.0, -3.0, -5.0, 3.0]) * np.cos(20 * t)
    qs, us = simulate(Q0, np.zeros(7), 0.3, 1e-3, kick)
    c0 = com_position(Q0)
    c = com_position(qs[-1])
    close(c, c0 + np.array([0.0, -0.5 * 9.81 * 0.09]), 3e-3)
    assert np.max(np.abs(qs[-1, 3:] - Q0[3:])) > 1e-3, "the legs should have moved"
