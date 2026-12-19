import numpy as np


def _cross2(a, b):
    return a[0] * b[1] - a[1] * b[0]


def rnea_planar(links, q, qd, qdd, g=9.81):
    n = len(links)
    th = w = al = 0.0
    a_o = np.array([0.0, g])          # gravity trick: base accelerates upward
    rec = []
    for i, L in enumerate(links):
        th += q[i]; w += qd[i]; al += qdd[i]
        e = np.array([np.cos(th), np.sin(th)]); ep = np.array([-e[1], e[0]])
        r_c = L["c"] * e; r_l = L["l"] * e
        a_c = a_o + al * L["c"] * ep - w * w * r_c
        rec.append((r_c, r_l, a_c, al))
        a_o = a_o + al * L["l"] * ep - w * w * r_l
    tau = np.zeros(n); f = np.zeros(2); nm = 0.0
    for i in reversed(range(n)):
        L = links[i]; r_c, r_l, a_c, al = rec[i]
        F = L["m"] * a_c
        nm = L["I"] * al + _cross2(r_c, F) + _cross2(r_l, f) + nm
        f = F + f
        tau[i] = nm
    return tau
