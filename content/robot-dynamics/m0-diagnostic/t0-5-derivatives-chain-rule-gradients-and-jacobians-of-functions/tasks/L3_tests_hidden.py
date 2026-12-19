import numpy as np

L1, L2 = 1.0, 0.7


def _fk(q):
    return np.array([L1 * np.cos(q[0]) + L2 * np.cos(q[0] + q[1]),
                     L1 * np.sin(q[0]) + L2 * np.sin(q[0] + q[1])])


def _jac(q):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-L1 * s1 - L2 * s12, -L2 * s12], [L1 * c1 + L2 * c12, L2 * c12]])


Q0 = np.array([0.3, 1.1])


def test_formulas_on_cube():
    f = lambda x: np.array([x[0] ** 3])
    close(fd_jacobian(f, np.array([1.0]), 1e-2, "forward"), [[3.0301]], 1e-9)
    close(fd_jacobian(f, np.array([1.0]), 1e-2, "central"), [[3.0001]], 1e-9)


def test_2r_both_methods():
    rng = np.random.default_rng(521)
    for _ in range(10):
        q = rng.uniform(-np.pi, np.pi, size=2)
        close(fd_jacobian(_fk, q, 1e-5, "central"), _jac(q), 1e-9)
        close(fd_jacobian(_fk, q, 1e-8, "forward"), _jac(q), 1e-6)


def test_call_counts():
    for method, expected in (("forward", 4), ("central", 6)):
        calls = [0]

        def f(x):
            calls[0] += 1
            return np.array([np.sum(np.sin(x)), x[0] * x[2]])

        J = np.asarray(fd_jacobian(f, np.array([0.1, 0.2, 0.3]), 1e-6, method), float)
        assert J.shape == (2, 3), f"{method}: expected shape (2, 3), got {J.shape}"
        assert calls[0] == expected, f"{method} with n = 3 should call f {expected} times, not {calls[0]}"


def test_unknown_method_rejected():
    try:
        fd_jacobian(_fk, Q0, 1e-6, "backward-ish")
    except ValueError:
        return
    raise AssertionError("an unknown method must raise ValueError")


def test_truncation_slopes():
    hs = np.logspace(-1, -3, 9)
    ef = np.asarray(fd_error_curve(_fk, _jac, Q0, hs, "forward"), float)
    ec = np.asarray(fd_error_curve(_fk, _jac, Q0, hs, "central"), float)
    assert ef.shape == hs.shape and ec.shape == hs.shape, "one error per step"
    sf = np.polyfit(np.log10(hs), np.log10(ef), 1)[0]
    sc = np.polyfit(np.log10(hs), np.log10(ec), 1)[0]
    assert 0.85 < sf < 1.15, f"forward error slope should be about 1, got {sf:.2f}"
    assert 1.8 < sc < 2.2, f"central error slope should be about 2, got {sc:.2f}"
    close(fitted_slope(hs, ef), sf, 1e-9)
    close(fitted_slope(hs, ec), sc, 1e-9)


def test_v_shape_and_best_steps():
    global __viz__
    hs = np.logspace(-14, -1, 27)
    ef = np.asarray(fd_error_curve(_fk, _jac, Q0, hs, "forward"), float)
    ec = np.asarray(fd_error_curve(_fk, _jac, Q0, hs, "central"), float)
    __viz__ = {"t": np.log10(hs).tolist(), "log10 error forward": np.log10(ef).tolist(),
               "log10 error central": np.log10(ec).tolist()}
    hf = best_step(_fk, _jac, Q0, hs, "forward")
    hc = best_step(_fk, _jac, Q0, hs, "central")
    assert 1e-10 <= hf <= 1e-6, f"best forward step should be near sqrt(eps) ~ 1e-8, got {hf:.1e}"
    assert 1e-7 <= hc <= 1e-3, f"best central step should be near eps^(1/3) ~ 1e-5, got {hc:.1e}"
    assert ec[0] > 100 * ec.min(), "at h = 1e-14 round-off must dominate (left arm of the V)"
    assert ec.min() < 1e-9 and ef.min() < 1e-6


def test_directional_check_accepts_correct_gradient():
    rng = np.random.default_rng(522)
    f = lambda x: (1 - x[0]) ** 2 + 100 * (x[1] - x[0] ** 2) ** 2 + np.sum(np.cos(x[2:]))
    g = lambda x: np.concatenate([[-2 * (1 - x[0]) - 400 * x[0] * (x[1] - x[0] ** 2), 200 * (x[1] - x[0] ** 2)],
                                  -np.sin(x[2:])])
    for _ in range(10):
        x = rng.uniform(-1.5, 1.5, size=6)
        v = rng.normal(size=6)
        r = directional_check(f, g, x, v)
        assert r < 1e-7, f"correct gradient rejected (relative error {r:.1e})"


def test_directional_check_catches_bug():
    rng = np.random.default_rng(523)
    f = lambda x: np.sum(x ** 3) + x[0] * x[1]
    g_bad = lambda x: 3 * x ** 2 + np.array([x[1], 0.0] + [0.0] * (len(x) - 2))  # missing x0 in d/dx1
    x = rng.uniform(0.5, 1.5, size=5)
    v = np.zeros(5)
    v[1] = 1.0
    r = directional_check(f, g_bad, x, v)
    assert r > 1e-2, f"a wrong gradient must be detected, relative error only {r:.1e}"


def test_directional_check_is_hessian_free():
    calls = [0]

    def f(x):
        calls[0] += 1
        return float(np.sum(x ** 2))

    directional_check(f, lambda x: 2 * x, np.ones(50), np.ones(50))
    assert calls[0] == 2, f"a directional check needs exactly 2 evaluations of f, not {calls[0]} (no full Jacobian)"
