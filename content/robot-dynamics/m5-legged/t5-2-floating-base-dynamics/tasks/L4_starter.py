from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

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


def contact_projector(Jc: NDArray[np.float64]) -> NDArray[np.float64]:
    """P = I - pinv(Jc) Jc.

    Args:
        Jc: shape (N, M), where N and M can be any size

    Returns:
        shape (N, M), where N and M can be any size
    """
    # TODO
    raise NotImplementedError("contact_projector")


def constrained_acceleration(
    M: NDArray[np.float64],
    h: NDArray[np.float64],
    S: NDArray[np.float64],
    tau: NDArray[np.float64],
    Jc: NDArray[np.float64],
    dJc_u: NDArray[np.float64],
) -> NDArray[np.float64]:
    """u_dot from [P M; Jc] u_dot = [P (S^T tau - h); -dJc_u] (least squares).

    Args:
        M: shape (N, M), where N and M can be any size
        h: shape (N,), where N can be any size
        S: shape (N, M), where N and M can be any size
        tau: shape (N,), where N can be any size
        Jc: shape (4, N), where N can be any size
        dJc_u: shape (4,)

    Returns:
        shape (N,), where N can be any size
    """
    # TODO
    raise NotImplementedError("constrained_acceleration")


def contact_forces(
    M: NDArray[np.float64],
    h: NDArray[np.float64],
    S: NDArray[np.float64],
    tau: NDArray[np.float64],
    Jc: NDArray[np.float64],
    u_dot: NDArray[np.float64],
) -> NDArray[np.float64]:
    """lambda from Jc^T lambda = M u_dot + h - S^T tau (least squares).

    Args:
        M: shape (N, M), where N and M can be any size
        h: shape (N,), where N can be any size
        S: shape (N, M), where N and M can be any size
        tau: shape (N,), where N can be any size
        Jc: shape (4, N), where N can be any size
        u_dot: shape (N,), where N can be any size

    Returns:
        shape (4,)
    """
    # TODO
    raise NotImplementedError("contact_forces")
