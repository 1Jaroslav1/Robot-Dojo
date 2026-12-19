import numpy as np


def _t44l4_A(k, Kf, m, D, dt):
    a = dt / m
    rv = np.array([-a * k, 1.0 - a * D, -a * Kf * k])
    return np.array([np.array([1.0, 0.0, 0.0]) + dt * rv, rv, [1.0, 0.0, 0.0]])


def _t44l4_rho(k, Kf, m, D, dt):
    return float(np.max(np.abs(np.linalg.eigvals(_t44l4_A(k, Kf, m, D, dt)))))


def _t44l4_limit(Kf, m, D, dt):
    lo, hi = 0.0, 9.0
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if _t44l4_rho(10 ** mid, Kf, m, D, dt) < 1:
            lo = mid
        else:
            hi = mid
    return 10 ** lo


def test_matrix():
    for args in [(2000.0, 1.0, 1.0, 20.0, 1e-3), (5e4, 3.0, 2.0, 10.0, 2e-3)]:
        close(transition_matrix(*args), _t44l4_A(*args), 1e-9)


def test_limit_and_trend():
    global __viz__
    Kfs = [0.0, 0.5, 1.0, 2.0, 4.0]
    lims = [float(stability_limit(Kf, 1.0, 20.0, 1e-3)) for Kf in Kfs]
    refs = [_t44l4_limit(Kf, 1.0, 20.0, 1e-3) for Kf in Kfs]
    __viz__ = {"Kf": Kfs, "k_env_limit": refs}
    for Kf, a, r in zip(Kfs, lims, refs):
        assert abs(a - r) <= 0.01 * r, f"Kf = {Kf}: limit {a:.4g} N/m, expected {r:.4g} N/m"
    assert all(refs[i + 1] < refs[i] for i in range(len(refs) - 1)), "more force gain must lower the limit"


def test_stable_below_unstable_above():
    lim = float(stability_limit(1.0, 1.0, 20.0, 1e-3))
    for k, grows in [(0.8 * lim, False), (1.2 * lim, True)]:
        s = np.array([0.001, 0.0, 0.0]); A = _t44l4_A(k, 1.0, 1.0, 20.0, 1e-3)
        for _ in range(3000):
            s = A @ s
        assert (np.abs(s[0]) > 0.001) == grows, f"k_env = {k:.4g}: expected {'growth' if grows else 'decay'}"
