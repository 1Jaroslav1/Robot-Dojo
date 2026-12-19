import time
import numpy as np

_RP3_LINKS = [{"l": 0.5, "m": 2.0, "c": 0.25, "I": 2.0 * 0.25 / 12},
              {"l": 0.4, "m": 1.5, "c": 0.2, "I": 1.5 * 0.16 / 12},
              {"l": 0.3, "m": 1.0, "c": 0.15, "I": 1.0 * 0.09 / 12}]
_RP3_PAYLOAD = 0.5
_RP3_CACHE = {}


def _rp3_ref(links, q, qd, payload, g):
    """Independent projected Newton-Euler model: M, h = b + g (payload = point mass at the tip)."""
    n = len(links); th = np.cumsum(q); o = [np.zeros(2)]
    for i in range(n):
        o.append(o[i] + links[i]["l"] * np.array([np.cos(th[i]), np.sin(th[i])]))
    perp = lambda v: np.array([-v[1], v[0]])
    od = [sum((perp(o[j] - o[k]) * qd[k] for k in range(j)), np.zeros(2)) for j in range(n)]
    bodies = [(links[i]["m"], o[i] + links[i]["c"] * np.array([np.cos(th[i]), np.sin(th[i])]), links[i]["I"], i)
              for i in range(n)]
    if payload:
        bodies.append((payload, o[n], 0.0, n - 1))
    M = np.zeros((n, n)); h = np.zeros(n)
    for m, c, I, i in bodies:
        Jv = np.zeros((2, n)); Jw = np.zeros(n)
        for j in range(i + 1):
            Jv[:, j] = perp(c - o[j]); Jw[j] = 1.0
        cd = Jv @ qd
        Jdq = sum((perp(cd - od[j]) * qd[j] for j in range(i + 1)), np.zeros(2))
        M += m * Jv.T @ Jv + I * np.outer(Jw, Jw)
        h += m * Jv.T @ (Jdq + np.array([0.0, g]))
    return M, h


def _rp3_energy(links, Q, QD, payload, g=9.81):
    """Vectorised energy over a trajectory; potential zero with all links hanging down."""
    TH = np.cumsum(Q, axis=1); W = np.cumsum(QD, axis=1); reach = sum(L["l"] for L in links)
    ox = np.zeros(len(Q)); oy = np.zeros(len(Q)); vx = np.zeros(len(Q)); vy = np.zeros(len(Q)); E = np.zeros(len(Q))
    for i, L in enumerate(links):
        c, s = np.cos(TH[:, i]), np.sin(TH[:, i])
        cvx = vx - L["c"] * W[:, i] * s; cvy = vy + L["c"] * W[:, i] * c
        E += 0.5 * L["m"] * (cvx ** 2 + cvy ** 2) + 0.5 * L["I"] * W[:, i] ** 2 + L["m"] * g * (oy + L["c"] * s + reach)
        ox, oy = ox + L["l"] * c, oy + L["l"] * s
        vx, vy = vx - L["l"] * W[:, i] * s, vy + L["l"] * W[:, i] * c
    return E + 0.5 * payload * (vx ** 2 + vy ** 2) + payload * g * (oy + reach)


def _rp3_states(seed, n):
    rng = np.random.default_rng(seed)
    return [(rng.uniform(-np.pi, np.pi, 3), rng.uniform(-3, 3, 3), rng.uniform(-10, 10, 3)) for _ in range(n)]


def _rp3_run():
    if "run" not in _RP3_CACHE:
        t0 = time.perf_counter()
        t, Q, QD = simulate(_RP3_LINKS, [-1.2, 0.3, 0.2], [0.0, 0.0, 0.0], 1e-3, 20.0, payload=_RP3_PAYLOAD)
        wall = time.perf_counter() - t0
        _RP3_CACHE["run"] = (np.asarray(t, float), np.asarray(Q, float), np.asarray(QD, float), wall)
    return _RP3_CACHE["run"]


def test_inverse_dynamics_matches_reference():
    for payload in (0.0, _RP3_PAYLOAD, 2.0):
        for q, qd, qdd in _rp3_states(201 + int(payload * 10), 7):
            M, h = _rp3_ref(_RP3_LINKS, q, qd, payload, 9.81)
            close(rnea(_RP3_LINKS, q, qd, qdd, 9.81, payload), M @ qdd + h, 1e-9)


def test_inverse_dynamics_other_arm():
    links = [{"l": 0.7, "m": 3.0, "c": 0.3, "I": 0.1}, {"l": 0.2, "m": 0.4, "c": 0.12, "I": 0.002},
             {"l": 0.45, "m": 0.9, "c": 0.3, "I": 0.02}]
    for q, qd, qdd in _rp3_states(210, 5):
        M, h = _rp3_ref(links, q, qd, 1.1, 3.0)
        close(rnea(links, q, qd, qdd, 3.0, 1.1), M @ qdd + h, 1e-9)


def test_crba_symmetric_pd_and_correct():
    for q, _, _ in _rp3_states(220, 6):
        Mc = np.asarray(crba(_RP3_LINKS, q, _RP3_PAYLOAD), float)
        close(Mc, Mc.T, 1e-12)
        assert np.linalg.eigvalsh(Mc).min() > 0, "M must be positive definite"
        close(Mc, _rp3_ref(_RP3_LINKS, q, np.zeros(3), _RP3_PAYLOAD, 9.81)[0], 1e-9)


def test_semi_implicit_step():
    q, qd, tau, dt = np.array([0.3, -0.5, 0.9]), np.array([1.0, -2.0, 0.5]), np.array([1.0, 0.5, -0.2]), 1e-3
    M, h = _rp3_ref(_RP3_LINKS, q, qd, _RP3_PAYLOAD, 9.81)
    qd1 = qd + dt * np.linalg.solve(M, tau - h)
    qn, qdn = semi_implicit_step(_RP3_LINKS, q, qd, tau, dt, _RP3_PAYLOAD)
    close(qdn, qd1, 1e-10)
    close(qn, q + dt * qd1, 1e-10)


def test_energy_drift_below_half_percent_over_20s():
    global __viz__
    t, Q, QD, wall = _rp3_run()
    assert Q.shape == (20001, 3), f"expected 20001 samples of 3 joints, got {Q.shape}"
    assert np.ptp(Q[:, 0]) > 0.3, "the arm should swing"
    E = _rp3_energy(_RP3_LINKS, Q, QD, _RP3_PAYLOAD)
    drift = np.abs(E - E[0]) / E[0] * 100
    idx = np.arange(0, len(t), 100)
    __viz__ = {"t": t[idx].tolist(), "energy": E[idx].tolist(), "energy_drift_percent": drift[idx].tolist(),
               "real_time_factor": [float(t[-1] / max(wall, 1e-9))]}
    assert drift.max() < 0.5, f"energy drift {drift.max():.3f}% >= 0.5%"
