import time
import numpy as np


def _crm(v):
    w, vx, vy = v
    return np.array([[0.0, 0.0, 0.0], [vy, 0.0, -w], [-vx, w, 0.0]])


def _crf(v):
    return -_crm(v).T


def _geometry(links, q):
    th = np.cumsum(q); o = np.zeros(2); S, Ib = [], []
    for i, L in enumerate(links):
        e = np.array([np.cos(th[i]), np.sin(th[i])])
        c = o + L["c"] * e; m = L["m"]
        S.append(np.array([1.0, o[1], -o[0]]))
        Ib.append(np.array([[L["I"] + m * (c @ c), -m * c[1], m * c[0]],
                            [-m * c[1], m, 0.0],
                            [m * c[0], 0.0, m]]))
        o = o + L["l"] * e
    return S, Ib


def aba_planar(links, q, qd, tau, g=9.81):
    n = len(links); S, Ib = _geometry(links, q)
    v = np.zeros(3); c = [None] * n; IA = [None] * n; pA = [None] * n
    for i in range(n):                                   # pass 1: velocities, bias terms
        vJ = S[i] * qd[i]; v = v + vJ
        c[i] = _crm(v) @ vJ
        IA[i] = Ib[i].copy(); pA[i] = _crf(v) @ Ib[i] @ v
    U = [None] * n; D = np.zeros(n); u = np.zeros(n)
    for i in reversed(range(n)):                         # pass 2: articulated inertias
        U[i] = IA[i] @ S[i]; D[i] = S[i] @ U[i]; u[i] = tau[i] - S[i] @ pA[i]
        if i > 0:
            Ia = IA[i] - np.outer(U[i], U[i]) / D[i]
            pa = pA[i] + Ia @ c[i] + U[i] * u[i] / D[i]
            IA[i - 1] = IA[i - 1] + Ia; pA[i - 1] = pA[i - 1] + pa
    a = np.array([0.0, 0.0, g]); qdd = np.zeros(n)
    for i in range(n):                                   # pass 3: accelerations
        a1 = a + c[i]
        qdd[i] = (u[i] - U[i] @ a1) / D[i]
        a = a1 + S[i] * qdd[i]
    return qdd


def _rnea(links, q, qd, qdd, g):
    n = len(links); th = w = al = 0.0; a_o = np.array([0.0, g]); rec = []
    for i, L in enumerate(links):
        th += q[i]; w += qd[i]; al += qdd[i]
        e = np.array([np.cos(th), np.sin(th)]); ep = np.array([-e[1], e[0]])
        rec.append((L["c"] * e, L["l"] * e, a_o + al * L["c"] * ep - w * w * L["c"] * e, al))
        a_o = a_o + al * L["l"] * ep - w * w * L["l"] * e
    tau = np.zeros(n); f = np.zeros(2); nm = 0.0
    for i in reversed(range(n)):
        r_c, r_l, a_c, al = rec[i]; F = links[i]["m"] * a_c
        nm = links[i]["I"] * al + (r_c[0] * F[1] - r_c[1] * F[0]) + (r_l[0] * f[1] - r_l[1] * f[0]) + nm
        f = F + f; tau[i] = nm
    return tau


def forward_dynamics_crba(links, q, qd, tau, g=9.81):
    n = len(links); z = np.zeros(n)
    h = _rnea(links, q, qd, z, g)
    M = np.column_stack([_rnea(links, q, z, e, 0.0) for e in np.eye(n)])
    return np.linalg.solve(M, np.asarray(tau, float) - h)


def benchmark(n_list, repeats=3):
    rng = np.random.default_rng(0); out = {}
    for n in n_list:
        links = [{"l": 0.5, "m": 1.0, "c": 0.25, "I": 0.02} for _ in range(n)]
        q, qd, tau = rng.uniform(-1, 1, (3, n)); res = {}
        for name, fn in (("aba", aba_planar), ("crba", forward_dynamics_crba)):
            t0 = time.perf_counter()
            for _ in range(repeats):
                fn(links, q, qd, tau)
            res[name] = max((time.perf_counter() - t0) / repeats, 1e-9)
        out[n] = res
    return out
