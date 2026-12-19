import numpy as np


def _r33l2_ref(links, q, qd, g):
    # projected Newton-Euler: M = sum m Jv^T Jv + I Jw^T Jw, b = sum m Jv^T (Jvdot qd), g = sum m Jv^T [0, g]
    n = len(links); th = np.cumsum(q)
    o = [np.zeros(2)]
    for i in range(n):
        o.append(o[i] + links[i]["l"] * np.array([np.cos(th[i]), np.sin(th[i])]))
    perp = lambda v: np.array([-v[1], v[0]])
    od = [sum((perp(o[j] - o[k]) * qd[k] for k in range(j)), np.zeros(2)) for j in range(n)]
    M = np.zeros((n, n)); b = np.zeros(n); gv = np.zeros(n)
    for i in range(n):
        L = links[i]; c = o[i] + L["c"] * np.array([np.cos(th[i]), np.sin(th[i])])
        Jv = np.zeros((2, n)); Jw = np.zeros(n)
        for j in range(i + 1):
            Jv[:, j] = perp(c - o[j]); Jw[j] = 1.0
        cd = Jv @ qd
        Jdq = sum((perp(cd - od[j]) * qd[j] for j in range(i + 1)), np.zeros(2))
        M += L["m"] * Jv.T @ Jv + L["I"] * np.outer(Jw, Jw)
        b += L["m"] * Jv.T @ Jdq
        gv += L["m"] * Jv.T @ np.array([0.0, g])
    return M, b, gv


def _r33l2_random_links(rng, n):
    out = []
    for _ in range(n):
        l = rng.uniform(0.2, 1.0); m = rng.uniform(0.3, 3.0)
        out.append({"l": l, "m": m, "c": rng.uniform(0.1, 0.9) * l, "I": m * l * l / 12})
    return out


def test_matches_2r_lagrange_point_masses():
    rng = np.random.default_rng(111)
    for _ in range(6):
        m1, m2 = rng.uniform(0.3, 3, 2); l1, l2 = rng.uniform(0.2, 1.2, 2)
        q, qd, qdd = rng.uniform(-3, 3, (3, 2))
        links = [{"l": l1, "m": m1, "c": l1, "I": 0.0}, {"l": l2, "m": m2, "c": l2, "I": 0.0}]
        c2, s2 = np.cos(q[1]), np.sin(q[1]); c1, c12 = np.cos(q[0]), np.cos(q.sum())
        M = np.array([[(m1 + m2) * l1 ** 2 + m2 * l2 ** 2 + 2 * m2 * l1 * l2 * c2, m2 * l2 ** 2 + m2 * l1 * l2 * c2],
                      [m2 * l2 ** 2 + m2 * l1 * l2 * c2, m2 * l2 ** 2]])
        h = m2 * l1 * l2 * s2
        b = np.array([-h * (2 * qd[0] * qd[1] + qd[1] ** 2), h * qd[0] ** 2])
        gv = 9.81 * np.array([(m1 + m2) * l1 * c1 + m2 * l2 * c12, m2 * l2 * c12])
        close(rnea_planar(links, q, qd, qdd), M @ qdd + b + gv, 1e-9)


def test_matches_projected_newton_euler_3_and_4_links():
    rng = np.random.default_rng(112)
    for n in (3, 4, 3, 4):
        links = _r33l2_random_links(rng, n)
        q, qd, qdd = rng.uniform(-3, 3, (3, n))
        M, b, gv = _r33l2_ref(links, q, qd, 9.81)
        close(rnea_planar(links, q, qd, qdd), M @ qdd + b + gv, 1e-9)


def test_gravity_argument():
    rng = np.random.default_rng(113)
    links = _r33l2_random_links(rng, 3); q = rng.uniform(-3, 3, 3); z = np.zeros(3)
    M, b, gv = _r33l2_ref(links, q, z, 3.7)
    close(rnea_planar(links, q, z, z, g=3.7), gv, 1e-9)
