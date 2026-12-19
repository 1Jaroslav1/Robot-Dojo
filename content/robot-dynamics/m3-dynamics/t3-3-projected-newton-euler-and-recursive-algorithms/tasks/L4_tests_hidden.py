import numpy as np


def _r33l4_ref(links, q, qd, g):
    n = len(links); th = np.cumsum(q)
    o = [np.zeros(2)]
    for i in range(n):
        o.append(o[i] + links[i]["l"] * np.array([np.cos(th[i]), np.sin(th[i])]))
    perp = lambda v: np.array([-v[1], v[0]])
    od = [sum((perp(o[j] - o[k]) * qd[k] for k in range(j)), np.zeros(2)) for j in range(n)]
    M = np.zeros((n, n)); h = np.zeros(n)
    for i in range(n):
        L = links[i]; c = o[i] + L["c"] * np.array([np.cos(th[i]), np.sin(th[i])])
        Jv = np.zeros((2, n)); Jw = np.zeros(n)
        for j in range(i + 1):
            Jv[:, j] = perp(c - o[j]); Jw[j] = 1.0
        cd = Jv @ qd
        Jdq = sum((perp(cd - od[j]) * qd[j] for j in range(i + 1)), np.zeros(2))
        M += L["m"] * Jv.T @ Jv + L["I"] * np.outer(Jw, Jw)
        h += L["m"] * Jv.T @ (Jdq + np.array([0.0, g]))
    return M, h


def _r33l4_links(rng, n):
    out = []
    for _ in range(n):
        l = rng.uniform(0.2, 1.0); m = rng.uniform(0.3, 3.0)
        out.append({"l": l, "m": m, "c": rng.uniform(0.1, 0.9) * l, "I": m * l * l / 12})
    return out


def test_aba_matches_reference():
    rng = np.random.default_rng(131)
    for n in (1, 2, 3, 5, 7):
        links = _r33l4_links(rng, n); q, qd, tau = rng.uniform(-3, 3, (3, n))
        M, h = _r33l4_ref(links, q, qd, 9.81)
        close(aba_planar(links, q, qd, tau), np.linalg.solve(M, tau - h), 1e-9)


def test_crba_forward_dynamics_matches_reference():
    rng = np.random.default_rng(132)
    for n in (2, 4, 6):
        links = _r33l4_links(rng, n); q, qd, tau = rng.uniform(-3, 3, (3, n))
        M, h = _r33l4_ref(links, q, qd, 9.81)
        close(forward_dynamics_crba(links, q, qd, tau), np.linalg.solve(M, tau - h), 1e-9)


def test_gravity_argument():
    rng = np.random.default_rng(133)
    links = _r33l4_links(rng, 3); q, qd, tau = rng.uniform(-3, 3, (3, 3))
    M, h = _r33l4_ref(links, q, qd, 0.0)
    close(aba_planar(links, q, qd, tau, g=0.0), np.linalg.solve(M, tau - h), 1e-9)


def test_benchmark_shape():
    res = benchmark([2, 4], repeats=1)
    assert set(res) == {2, 4}, f"keys {set(res)}"
    for n, d in res.items():
        assert set(d) >= {"aba", "crba"}, f"n={n}: keys {set(d)}"
        assert all(float(d[k]) > 0 for k in ("aba", "crba")), f"n={n}: times must be > 0"
