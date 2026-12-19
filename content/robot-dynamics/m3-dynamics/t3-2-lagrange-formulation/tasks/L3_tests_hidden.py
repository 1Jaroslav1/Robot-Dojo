import numpy as np

_R32L3_P = dict(mc=1.2, mp=0.35, l=0.7)
_R32L3_CACHE = {}


def _r32l3_terms(q, qd, mc, mp, l, g=9.81):
    c, s = np.cos(q[1]), np.sin(q[1])
    M = np.array([[mc + mp, mp * l * c], [mp * l * c, mp * l * l]])
    b = np.array([-mp * l * s * qd[1] ** 2, 0.0])
    gv = np.array([0.0, mp * g * l * s])
    return M, b, gv


def _r32l3_run(F):
    if F not in _R32L3_CACHE:
        Q, QD = simulate_cartpole([0.0, 2.8], [0.0, 0.0], F, 0.002, 1000, **_R32L3_P)
        _R32L3_CACHE[F] = (np.asarray(Q, float), np.asarray(QD, float))
    return _R32L3_CACHE[F]


def _r32l3_energy(Q, QD, mc, mp, l, g=9.81):
    c = np.cos(Q[:, 1])
    T = 0.5 * (mc + mp) * QD[:, 0] ** 2 + mp * l * c * QD[:, 0] * QD[:, 1] + 0.5 * mp * l * l * QD[:, 1] ** 2
    return T - mp * g * l * c


def _r32l3_px(Q, QD, mc, mp, l):
    return (mc + mp) * QD[:, 0] + mp * l * np.cos(Q[:, 1]) * QD[:, 1]


def test_terms_match_reference():
    rng = np.random.default_rng(81)
    for _ in range(6):
        q = rng.uniform(-3, 3, 2); qd = rng.uniform(-3, 3, 2); mc, mp, l = rng.uniform(0.2, 2, 3)
        M, b, gv = _r32l3_terms(q, qd, mc, mp, l)
        close(cartpole_M(q, mc, mp, l), M, 1e-10)
        close(cartpole_b(q, qd, mc, mp, l), b, 1e-10)
        close(cartpole_g(q, mc, mp, l), gv, 1e-10)


def test_free_motion_conserves_energy_and_px():
    Q, QD = _r32l3_run(0.0)
    assert Q.shape == (1001, 2)
    assert np.ptp(Q[:, 1]) > 1.0, "the pole should swing"
    E = _r32l3_energy(Q, QD, **_R32L3_P)
    assert np.max(np.abs(E - E[0])) < 1e-5 * abs(E[0]) + 1e-6, f"energy drift {np.max(np.abs(E - E[0])):.3g}"
    px = _r32l3_px(Q, QD, **_R32L3_P)
    assert np.max(np.abs(px - px[0])) < 1e-6, f"momentum drift {np.max(np.abs(px - px[0])):.3g}"


def test_constant_force_changes_px_linearly():
    Q, QD = _r32l3_run(1.5)
    px = _r32l3_px(Q, QD, **_R32L3_P)
    close(px[-1] - px[0], 1.5 * 2.0, 1e-6)
