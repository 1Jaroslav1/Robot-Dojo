import numpy as np


def _rot(axis, a):
    k = np.asarray(axis, float); k = k / np.linalg.norm(k)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _fk(table, q):
    R = np.eye(3); o = np.zeros(3); out = []
    for i, L in enumerate(table):
        o = o + R @ np.asarray(L["p"], float)
        z = R @ np.asarray(L["axis"], float); z = z / np.linalg.norm(z)
        R = R @ _rot(L["axis"], q[i])
        out.append((o, z, R, o + R @ np.asarray(L["c"], float)))
    return out


def rnea(table, q, qd, qdd, gvec):
    kin = _fk(table, q); n = len(table)
    w = np.zeros(3); wd = np.zeros(3); a = -np.asarray(gvec, float); o_prev = np.zeros(3)
    F, N = [], []
    for i, L in enumerate(table):
        o, z, R, c = kin[i]
        a = a + np.cross(wd, o - o_prev) + np.cross(w, np.cross(w, o - o_prev))   # joint origin acc.
        wd = wd + z * qdd[i] + np.cross(w, z * qd[i])
        w = w + z * qd[i]
        r = c - o
        ac = a + np.cross(wd, r) + np.cross(w, np.cross(w, r))
        Iw = R @ np.asarray(L["I"], float) @ R.T
        F.append(L["m"] * ac); N.append(Iw @ wd + np.cross(w, Iw @ w)); o_prev = o
    tau = np.zeros(n); f = np.zeros(3); m = np.zeros(3)
    for i in reversed(range(n)):
        o, z, R, c = kin[i]
        o_next = kin[i + 1][0] if i + 1 < n else o
        m = N[i] + m + np.cross(c - o, F[i]) + np.cross(o_next - o, f)
        f = F[i] + f
        tau[i] = z @ m
    return tau


def crba(table, q):
    kin = _fk(table, q); n = len(table); M = np.zeros((n, n))
    mC = 0.0; cC = np.zeros(3); IC = np.zeros((3, 3))
    for i in reversed(range(n)):
        o, z, R, c = kin[i]; L = table[i]; m = L["m"]
        Ii = R @ np.asarray(L["I"], float) @ R.T
        c_new = (mC * cC + m * c) / (mC + m)
        shift = lambda I, mass, r: I + mass * (r @ r * np.eye(3) - np.outer(r, r))
        IC = shift(IC, mC, cC - c_new) + shift(Ii, m, c - c_new)
        mC, cC = mC + m, c_new
        Fi = mC * np.cross(z, cC - o)        # force for unit qdd_i (composite i..n)
        Ni = IC @ z                          # moment about the composite COM
        for j in range(i + 1):
            oj, zj = kin[j][0], kin[j][1]
            M[j, i] = M[i, j] = zj @ (Ni + np.cross(cC - oj, Fi))
    return M
