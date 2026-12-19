import numpy as np


def _vdp(mu):
    return lambda t, s: np.array([s[1], mu * (1 - s[0] ** 2) * s[1] - s[0]])


def test_dopri_step_is_fifth_order_exact_on_quartic():
    # x_dot = t^4 integrates exactly with a 5th-order quadrature; the embedded 4th-order one is not exact
    f = lambda t, x: np.array([t ** 4])
    x5, err = dopri_step(f, 0.5, np.array([1.0]), 0.3)
    close(x5, [1.0 + (0.8 ** 5 - 0.5 ** 5) / 5], 1e-14)
    assert abs(np.asarray(err).ravel()[0]) > 1e-8, "the error estimate must be x5 - x4 (nonzero here)"
    # cubic: both solutions exact, error estimate ~ 0
    x5, err = dopri_step(lambda t, x: np.array([t ** 3]), 0.0, np.array([0.0]), 1.0)
    close(x5, [0.25], 1e-14)
    close(err, [0.0], 1e-14)


def test_dopri_step_vector_state():
    A = np.array([[0.0, 1.0], [-1.0, 0.0]])
    x5, err = dopri_step(lambda t, x: A @ x, 0.0, np.array([1.0, 0.0]), 0.1)
    close(x5, [np.cos(0.1), -np.sin(0.1)], 1e-9)
    assert np.asarray(err).shape == (2,)


def test_accuracy_follows_tolerance():
    exact = np.exp(-5.0)
    tight = rk45(lambda t, x: -x, 0.0, [1.0], 5.0, rtol=1e-9, atol=1e-13)
    loose = rk45(lambda t, x: -x, 0.0, [1.0], 5.0, rtol=1e-4, atol=1e-8)
    close(tight["t"][-1], 5.0, 0)
    close(tight["x"][-1], [exact], 1e-8)
    close(loose["x"][-1], [exact], 1e-4)
    assert tight["n_accepted"] > 2 * loose["n_accepted"], "a tighter tolerance must take more steps"
    assert np.asarray(tight["x"]).shape == (len(tight["t"]), 1)
    assert np.all(np.diff(tight["t"]) > 0)


def test_rotation_over_a_period():
    A = np.array([[0.0, 1.0], [-1.0, 0.0]])
    r = rk45(lambda t, x: A @ x, 0.0, [1.0, 0.0], 2 * np.pi, rtol=1e-8, atol=1e-10)
    close(r["x"][-1], [1.0, 0.0], 1e-6)


def test_steps_are_adaptive():
    r = rk45(_vdp(1.0), 0.0, [2.0, 0.0], 20.0, rtol=1e-6, atol=1e-9)
    d = np.diff(r["t"])
    assert d.max() > 5 * d.min(), "step sizes should change with the solution"
    assert r["n_accepted"] < 400, f"non-stiff van der Pol needs few steps, you used {r['n_accepted']}"
    tries = r["n_accepted"] + r["n_rejected"]
    assert 6 * tries <= r["n_feval"] <= 7 * tries + 1, "n_feval: 7 evaluations per attempted step (6 with FSAL)"


def test_vdp_mu1_against_fine_rk4():
    f = _vdp(1.0)
    r = rk45(f, 0.0, [2.0, 0.0], 5.0, rtol=1e-9, atol=1e-12)
    x, h = np.array([2.0, 0.0]), 5.0 / 5000
    for k in range(5000):
        t = k * h
        k1 = f(t, x); k2 = f(t + h / 2, x + h / 2 * k1); k3 = f(t + h / 2, x + h / 2 * k2); k4 = f(t + h, x + h * k3)
        x = x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    close(r["x"][-1], x, 1e-6)


def test_stiffness_forces_small_steps():
    # x_dot = -lam (x - cos t): after a short transient x ~ cos t, smooth, yet the explicit method
    # needs dt ~ 3.3 / lam because of stability, not accuracy
    n = {}
    for lam in (10.0, 1000.0):
        r = rk45(lambda t, x: -lam * (x - np.cos(t)), 0.0, [0.0], 3.0, rtol=1e-5, atol=1e-8)
        n[lam] = r["n_accepted"]
        exact = (lam**2 * np.cos(3.0) + lam * np.sin(3.0) - lam**2 * np.exp(-3.0 * lam)) / (lam**2 + 1)
        close(r["x"][-1], [exact], 1e-3)
    assert n[1000.0] > 20 * n[10.0], f"stiff case should need far more steps ({n})"


def test_vdp_stiff_step_count():
    r1 = rk45(_vdp(1.0), 0.0, [2.0, 0.0], 20.0, rtol=1e-6, atol=1e-9)
    r100 = rk45(_vdp(100.0), 0.0, [2.0, 0.0], 20.0, rtol=1e-6, atol=1e-9)
    assert r100["n_accepted"] > 5 * r1["n_accepted"], "van der Pol with mu = 100 is stiff"
    assert np.diff(r100["t"]).max() < 0.05, "explicit steps are capped by stability on the slow branch"
