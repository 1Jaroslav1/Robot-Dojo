import numpy as np


def _r33l3_rot(axis, a):
    k = np.asarray(axis, float); k = k / np.linalg.norm(k)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _r33l3_ref(table, q, qd, gvec):
    """Projected Newton-Euler with exact Jdot terms: returns M, b, g."""
    n = len(table); R = np.eye(3); o = np.zeros(3); O, Z, Rs, C = [], [], [], []
    for i, L in enumerate(table):
        o = o + R @ np.asarray(L["p"], float)
        z = R @ np.asarray(L["axis"], float); z = z / np.linalg.norm(z)
        R = R @ _r33l3_rot(L["axis"], q[i])
        O.append(o); Z.append(z); Rs.append(R); C.append(o + R @ np.asarray(L["c"], float))
    wprev = [sum((Z[k] * qd[k] for k in range(j)), np.zeros(3)) for j in range(n)]
    od = [sum((np.cross(Z[k], O[j] - O[k]) * qd[k] for k in range(j)), np.zeros(3)) for j in range(n)]
    M = np.zeros((n, n)); b = np.zeros(n); g = np.zeros(n); gv = np.asarray(gvec, float)
    for i, L in enumerate(table):
        Jv = np.zeros((3, n)); Jw = np.zeros((3, n))
        for j in range(i + 1):
            Jv[:, j] = np.cross(Z[j], C[i] - O[j]); Jw[:, j] = Z[j]
        cd = Jv @ qd; w = Jw @ qd
        Jvdq = sum((np.cross(np.cross(wprev[j], Z[j]), C[i] - O[j]) + np.cross(Z[j], cd - od[j])) * qd[j]
                   for j in range(i + 1))
        Jwdq = sum(np.cross(wprev[j], Z[j]) * qd[j] for j in range(i + 1))
        Iw = Rs[i] @ np.asarray(L["I"], float) @ Rs[i].T
        M += L["m"] * Jv.T @ Jv + Jw.T @ Iw @ Jw
        b += L["m"] * Jv.T @ Jvdq + Jw.T @ (Iw @ Jwdq + np.cross(w, Iw @ w))
        g -= L["m"] * Jv.T @ gv
    return M, b, g


def _r33l3_random_table(rng, n):
    T = []
    for i in range(n):
        A = rng.normal(size=(3, 3)); I = A @ A.T * 0.01 + 0.002 * np.eye(3)
        ax = rng.normal(size=3)
        T.append({"p": rng.uniform(-0.3, 0.3, 3).tolist() if i else [0, 0, 0.1],
                  "axis": (ax / np.linalg.norm(ax)).tolist(), "m": float(rng.uniform(0.3, 3.0)),
                  "c": rng.uniform(-0.2, 0.2, 3).tolist(), "I": I})
    return T


def test_rnea_matches_lagrange_on_random_states():
    rng = np.random.default_rng(121); gv = np.array([0, 0, -9.81])
    for n in (3, 4, 5, 3, 6):
        T = _r33l3_random_table(rng, n)
        q, qd, qdd = rng.uniform(-3, 3, (3, n))
        M, b, g = _r33l3_ref(T, q, qd, gv)
        close(rnea(T, q, qd, qdd, gv), M @ qdd + b + g, 1e-9)


def test_crba_matches_and_is_spd():
    rng = np.random.default_rng(122)
    for n in (2, 3, 5, 6):
        T = _r33l3_random_table(rng, n); q = rng.uniform(-3, 3, n)
        Mc = np.asarray(crba(T, q), float)
        close(Mc, Mc.T, 1e-12)
        assert np.linalg.eigvalsh(Mc).min() > 0, "M must be positive definite"
        close(Mc, _r33l3_ref(T, q, np.zeros(n), np.zeros(3))[0], 1e-9)


def test_rnea_and_crba_agree():
    rng = np.random.default_rng(123)
    T = _r33l3_random_table(rng, 4); q = rng.uniform(-3, 3, 4); z = np.zeros(4)
    cols = np.column_stack([rnea(T, q, z, e, np.zeros(3)) for e in np.eye(4)])
    close(cols, crba(T, q), 1e-9)
