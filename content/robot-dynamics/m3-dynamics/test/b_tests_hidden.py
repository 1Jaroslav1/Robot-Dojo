import numpy as np


def _rtb_ref(links, q, g):
    n = len(links); th = np.cumsum(q); o = [np.zeros(2)]
    for i in range(n):
        o.append(o[i] + links[i]["l"] * np.array([np.cos(th[i]), np.sin(th[i])]))
    M = np.zeros((n, n)); gv = np.zeros(n)
    for i, L in enumerate(links):
        c = o[i] + L["c"] * np.array([np.cos(th[i]), np.sin(th[i])])
        Jv = np.zeros((2, n)); Jw = np.zeros(n)
        for j in range(i + 1):
            d = c - o[j]; Jv[:, j] = [-d[1], d[0]]; Jw[j] = 1.0
        M += L["m"] * Jv.T @ Jv + L["I"] * np.outer(Jw, Jw)
        gv += L["m"] * g * Jv[1]
    return M, gv


def _rtb_links(rng, n):
    out = []
    for _ in range(n):
        l = rng.uniform(0.2, 1.0); m = rng.uniform(0.3, 3.0)
        out.append({"l": l, "m": m, "c": rng.uniform(0.1, 0.9) * l, "I": rng.uniform(0.2, 1.5) * m * l * l / 12})
    return out


def test_mass_matrix_random_arms():
    rng = np.random.default_rng(311)
    for n in (3, 3, 2, 4, 5):
        links = _rtb_links(rng, n); q = rng.uniform(-np.pi, np.pi, n)
        M = np.asarray(mass_matrix(links, q), float)
        close(M, _rtb_ref(links, q, 9.81)[0], 1e-9)
        close(M, M.T, 1e-12)


def test_gravity_random_arms():
    rng = np.random.default_rng(312)
    for n in (3, 3, 2, 4):
        links = _rtb_links(rng, n); q = rng.uniform(-np.pi, np.pi, n)
        close(gravity(links, q), _rtb_ref(links, q, 9.81)[1], 1e-9)
    links = _rtb_links(rng, 3); q = rng.uniform(-np.pi, np.pi, 3)
    close(gravity(links, q, g=1.62), _rtb_ref(links, q, 1.62)[1], 1e-9)


def test_hanging_arm_has_no_gravity_torque():
    rng = np.random.default_rng(313)
    links = _rtb_links(rng, 3)
    close(gravity(links, [-np.pi / 2, 0.0, 0.0]), np.zeros(3), 1e-9)
