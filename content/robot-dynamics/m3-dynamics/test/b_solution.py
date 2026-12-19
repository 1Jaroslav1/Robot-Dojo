import numpy as np


def _com_jacobians(links, q):
    n = len(links); th = np.cumsum(q); o = [np.zeros(2)]
    for i in range(n):
        o.append(o[i] + links[i]["l"] * np.array([np.cos(th[i]), np.sin(th[i])]))
    for i, L in enumerate(links):
        c = o[i] + L["c"] * np.array([np.cos(th[i]), np.sin(th[i])])
        Jv = np.zeros((2, n)); Jw = np.zeros(n)
        for j in range(i + 1):
            d = c - o[j]; Jv[:, j] = (-d[1], d[0]); Jw[j] = 1.0
        yield L, Jv, Jw


def mass_matrix(links, q):
    n = len(links); M = np.zeros((n, n))
    for L, Jv, Jw in _com_jacobians(links, q):
        M += L["m"] * Jv.T @ Jv + L["I"] * np.outer(Jw, Jw)
    return M


def gravity(links, q, g=9.81):
    # U = sum m g y_c  ->  dU/dq = sum m g (row y of Jv)
    return sum(L["m"] * g * Jv[1] for L, Jv, _ in _com_jacobians(links, q))
