import numpy as np


def _r32l4_rot(axis, a):
    k = np.asarray(axis, float); k = k / np.linalg.norm(k)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _r32l4_rnea(table, q, qd, qdd, gvec):
    # independent reference: world-frame recursive Newton-Euler
    R = np.eye(3); o = np.zeros(3); w = np.zeros(3); wd = np.zeros(3); a = -np.asarray(gvec, float)
    links = []
    for i, L in enumerate(table):
        o_new = o + R @ np.asarray(L["p"], float)
        z = R @ np.asarray(L["axis"], float); z = z / np.linalg.norm(z)
        a = a + np.cross(wd, o_new - o) + np.cross(w, np.cross(w, o_new - o))
        wd = wd + z * qdd[i] + np.cross(w, z * qd[i])
        w = w + z * qd[i]
        R = R @ _r32l4_rot(L["axis"], q[i]); o = o_new
        r = R @ np.asarray(L["c"], float)
        ac = a + np.cross(wd, r) + np.cross(w, np.cross(w, r))
        Iw = R @ np.asarray(L["I"], float) @ R.T
        links.append((o.copy(), z, r, L["m"] * ac, Iw @ wd + np.cross(w, Iw @ w)))
    tau = np.zeros(len(table)); f = np.zeros(3); n = np.zeros(3); o_next = None
    for i in reversed(range(len(table))):
        oi, z, r, F, N = links[i]
        n = N + n + np.cross(r, F) + (np.cross(o_next - oi, f) if o_next is not None else 0)
        f = F + f
        tau[i] = z @ n; o_next = oi
    return tau


def _r32l4_table():
    def rod(m, L, axis):  # rod inertia about its COM along a body axis
        d = [m * L * L / 12] * 3; d["xyz".index(axis)] = 1e-4; return np.diag(d)
    return [
        {"p": [0, 0, 0.1], "axis": [0, 0, 1], "m": 2.0, "c": [0, 0, 0.15], "I": rod(2.0, 0.3, "z")},
        {"p": [0, 0, 0.3], "axis": [0, 1, 0], "m": 1.5, "c": [0.2, 0, 0], "I": rod(1.5, 0.4, "x")},
        {"p": [0.4, 0, 0], "axis": [0, 1, 0], "m": 0.8, "c": [0.15, 0.01, 0], "I": rod(0.8, 0.3, "x") + 0.001 * np.eye(3)},
    ]


def _r32l4_states(seed, n=5):
    rng = np.random.default_rng(seed)
    return [(rng.uniform(-np.pi, np.pi, 3), rng.uniform(-2, 2, 3)) for _ in range(n)]


def test_mass_matrix_matches_rnea():
    T = _r32l4_table(); z3 = np.zeros(3)
    for q, _ in _r32l4_states(91):
        Mref = np.column_stack([_r32l4_rnea(T, q, z3, e, z3) for e in np.eye(3)])
        M = np.asarray(mass_matrix(T, q), float)
        close(M, Mref, 1e-9)


def test_gravity_matches_rnea():
    T = _r32l4_table(); z3 = np.zeros(3); gv = np.array([0, 0, -9.81])
    for q, _ in _r32l4_states(92):
        close(gravity_vector(T, q, gv), _r32l4_rnea(T, q, z3, z3, gv), 1e-9)


def test_coriolis_matches_rnea():
    T = _r32l4_table(); z3 = np.zeros(3)
    for q, qd in _r32l4_states(93):
        close(coriolis_vector(T, q, qd), _r32l4_rnea(T, q, qd, z3, z3), 1e-6)


def test_other_chain_two_links_x_axis():
    T = [{"p": [0, 0, 0], "axis": [1, 0, 0], "m": 1.0, "c": [0, 0.3, 0], "I": 0.01 * np.eye(3)},
         {"p": [0, 0.5, 0], "axis": [0, 0, 1], "m": 0.7, "c": [0.2, 0, 0.05], "I": np.diag([0.001, 0.004, 0.004])}]
    z2 = np.zeros(2); gv = np.array([0, 0, -9.81])
    q, qd = np.array([0.4, -1.1]), np.array([1.3, 0.6])
    close(mass_matrix(T, q), np.column_stack([_r32l4_rnea(T, q, z2, e, np.zeros(3)) for e in np.eye(2)]), 1e-9)
    close(gravity_vector(T, q, gv), _r32l4_rnea(T, q, z2, z2, gv), 1e-9)
    close(coriolis_vector(T, q, qd), _r32l4_rnea(T, q, qd, z2, np.zeros(3)), 1e-6)
