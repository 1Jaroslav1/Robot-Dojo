import numpy as np


def _rot(axis, a):
    k = np.asarray(axis, float); k = k / np.linalg.norm(k)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _kinematics(table, q):
    """World joint origins o_i, axes z_i, link rotations R_i and COM positions c_i."""
    R = np.eye(3); o = np.zeros(3); out = []
    for i, L in enumerate(table):
        o = o + R @ np.asarray(L["p"], float)
        z = R @ np.asarray(L["axis"], float); z = z / np.linalg.norm(z)
        R = R @ _rot(L["axis"], q[i])
        out.append((o, z, R, o + R @ np.asarray(L["c"], float)))
    return out


def _com_jacobians(table, q):
    kin = _kinematics(table, q); n = len(table); Js = []
    for i in range(n):
        Jv = np.zeros((3, n)); Jw = np.zeros((3, n))
        for j in range(i + 1):
            oj, zj = kin[j][0], kin[j][1]
            Jv[:, j] = np.cross(zj, kin[i][3] - oj); Jw[:, j] = zj
        Js.append((Jv, Jw, kin[i][2]))
    return Js


def mass_matrix(table, q):
    n = len(table); M = np.zeros((n, n))
    for L, (Jv, Jw, R) in zip(table, _com_jacobians(table, q)):
        Iw = R @ np.asarray(L["I"], float) @ R.T
        M += L["m"] * Jv.T @ Jv + Jw.T @ Iw @ Jw
    return M


def gravity_vector(table, q, gvec):
    g = np.asarray(gvec, float)
    return -sum(L["m"] * Jv.T @ g for L, (Jv, _, _) in zip(table, _com_jacobians(table, q)))


def coriolis_vector(table, q, qd, h=1e-6):
    q = np.asarray(q, float); qd = np.asarray(qd, float); n = len(q)
    dM = []
    for k in range(n):
        e = np.zeros(n); e[k] = h
        dM.append((mass_matrix(table, q + e) - mass_matrix(table, q - e)) / (2 * h))
    Mdot = sum(dM[k] * qd[k] for k in range(n))
    grad = np.array([qd @ dM[k] @ qd for k in range(n)])
    return Mdot @ qd - 0.5 * grad
