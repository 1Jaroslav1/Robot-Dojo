import numpy as np


def test_rhs_value():
    close(oscillator_rhs(0.5, 2.0)(0.0, np.array([1.0, 1.0])), [1.0, -6.0], 1e-12)
    close(oscillator_rhs(0.0, 3.0)(1.7, np.array([2.0, 0.0])), [0.0, -18.0], 1e-12)


def test_analytic_all_regimes_satisfy_ode():
    rng = np.random.default_rng(611)
    h = 1e-4
    for zeta in (0.0, 0.1, 0.7, 1.0, 2.0, 5.0):
        omega, x0, v0 = rng.uniform(0.5, 3), rng.uniform(-1, 1), rng.uniform(-1, 1)
        t = np.linspace(0.1, 3, 11)
        x = analytic(zeta, omega, x0, v0, t)
        xd = (analytic(zeta, omega, x0, v0, t + h) - analytic(zeta, omega, x0, v0, t - h)) / (2 * h)
        xdd = (analytic(zeta, omega, x0, v0, t + h) - 2 * x + analytic(zeta, omega, x0, v0, t - h)) / h**2
        close(xdd + 2 * zeta * omega * xd + omega**2 * x, np.zeros(11), 1e-5)
        close(analytic(zeta, omega, x0, v0, 0.0), x0, 1e-12)
        v_start = (analytic(zeta, omega, x0, v0, h) - analytic(zeta, omega, x0, v0, -h)) / (2 * h)
        close(v_start, v0, 1e-6)


def test_trajectory_shapes():
    f = oscillator_rhs(0.2, 1.0)
    for method in (euler, rk4):
        s = np.asarray(method(f, np.array([1.0, 0.0]), 1.0, 10), float)
        assert s.shape == (11, 2), f"{method.__name__}: expected shape (11, 2), got {s.shape}"
        close(s[0], [1.0, 0.0], 0)


def test_rk4_matches_analytic():
    for zeta, omega in ((0.1, 2.0), (1.0, 1.5), (2.0, 1.0)):
        f = oscillator_rhs(zeta, omega)
        s = np.asarray(rk4(f, np.array([1.0, -0.5]), 10.0, 1000), float)
        t = np.linspace(0, 10, 1001)
        close(s[:, 0], analytic(zeta, omega, 1.0, -0.5, t), 1e-7)


def test_euler_is_first_order_and_rk4_fourth():
    f = oscillator_rhs(0.1, 2.0)
    ex = analytic(0.1, 2.0, 1.0, 0.0, 5.0)
    eE = [abs(np.asarray(euler(f, np.array([1.0, 0.0]), 5.0, n), float)[-1, 0] - ex) for n in (4000, 8000)]
    eR = [abs(np.asarray(rk4(f, np.array([1.0, 0.0]), 5.0, n), float)[-1, 0] - ex) for n in (100, 200)]
    assert 1.8 < eE[0] / eE[1] < 2.2, f"Euler error ratio {eE[0] / eE[1]:.2f}, expected about 2"
    assert 13 < eR[0] / eR[1] < 19, f"RK4 error ratio {eR[0] / eR[1]:.2f}, expected about 16"


def test_rk4_uses_four_evaluations_per_step():
    calls = [0]
    g = oscillator_rhs(0.3, 1.0)

    def f(t, s):
        calls[0] += 1
        return g(t, s)

    rk4(f, np.array([1.0, 0.0]), 1.0, 25)
    assert calls[0] == 100, f"RK4 needs 4 evaluations per step: expected 100, got {calls[0]}"


def test_rk4_passes_correct_times():
    # x_dot = cos(t) -> x = sin(t): wrong stage times give an O(dt) error
    f = lambda t, s: np.array([np.cos(t)])
    s = np.asarray(rk4(f, np.array([0.0]), 2.0, 20), float)
    close(s[-1, 0], np.sin(2.0), 1e-6)
    s = np.asarray(euler(f, np.array([0.0]), 2.0, 2), float)
    close(s[-1, 0], np.cos(0.0) + np.cos(1.0), 1e-12)


def test_euler_gains_energy_on_undamped_oscillator():
    f = oscillator_rhs(0.0, 1.0)
    s = np.asarray(euler(f, np.array([1.0, 0.0]), 10.0, 200), float)
    E = s[:, 0] ** 2 + s[:, 1] ** 2
    assert np.all(np.diff(E) > 0), "explicit Euler multiplies the energy by (1 + dt^2) every step"
    close(E[-1], (1 + 0.05**2) ** 200, 1e-9)
