import numpy as np

_f = lambda t, x: -x


def test_single_steps():
    close(euler_step(_f, 0.0, np.array([1.0]), 0.1), [0.9], 1e-15)
    close(rk4_step(_f, 0.0, np.array([1.0]), 0.1), [1 - 0.1 + 0.005 - 0.1**3 / 6 + 0.1**4 / 24], 1e-15)
    g = lambda t, x: np.array([np.cos(t)])
    close(rk4_step(g, 1.0, np.array([0.0]), 0.2), [np.sin(1.2) - np.sin(1.0)], 1e-6)


def test_convergence_orders():
    global __viz__
    dts = 0.2 / 2.0 ** np.arange(6)
    eE = np.asarray(errors_at_T(euler_step, _f, np.array([1.0]), 1.0, [np.exp(-1.0)], dts), float)
    eR = np.asarray(errors_at_T(rk4_step, _f, np.array([1.0]), 1.0, [np.exp(-1.0)], dts), float)
    __viz__ = {"t": np.log10(dts).tolist(), "log10 error Euler": np.log10(eE).tolist(),
               "log10 error RK4": np.log10(eR).tolist()}
    pE, pR = convergence_order(dts, eE), convergence_order(dts, eR)
    assert 0.9 < pE < 1.1, f"Euler order {pE:.2f}, expected 1"
    assert 3.7 < pR < 4.3, f"RK4 order {pR:.2f}, expected 4"
    close(pE, np.polyfit(np.log(dts), np.log(eE), 1)[0], 1e-9)


def test_orders_on_a_system():
    A = np.array([[0.0, 1.0], [-4.0, -1.0]])
    f = lambda t, x: A @ x
    w, V = np.linalg.eig(A)
    x0 = np.array([1.0, 0.0])
    exact = np.real(V @ (np.exp(w * 2.0) * np.linalg.solve(V, x0)))
    dts = 0.05 / 2.0 ** np.arange(4)
    pR = convergence_order(dts, errors_at_T(rk4_step, f, x0, 2.0, exact, dts))
    assert 3.7 < pR < 4.3, f"RK4 order on a 2-D system {pR:.2f}"


def test_euler_limits():
    close(max_stable_dt_euler(-50.0), 0.04, 1e-12)
    close(max_stable_dt_euler([[0.0, 1.0], [-4.0, -1.0]]), 0.25, 1e-12)   # lambda = -0.5 +- 1.936j
    close(max_stable_dt_euler(np.diag([-1.0, -10.0, -100.0])), 0.02, 1e-12)
    assert max_stable_dt_euler([[0.0, 1.0], [-1.0, 0.0]]) == 0.0, "undamped oscillator: no stable dt"
    assert max_stable_dt_euler(0.5) == 0.0, "growing system: no stable dt"
    assert max_stable_dt_euler(np.zeros((2, 2))) == np.inf


def test_euler_limit_matches_simulation():
    rng = np.random.default_rng(621)
    for _ in range(5):
        zeta, omega = rng.uniform(0.05, 0.8), rng.uniform(1, 20)
        A = np.array([[0.0, 1.0], [-omega**2, -2 * zeta * omega]])
        dt_max = max_stable_dt_euler(A)
        f = lambda t, x: A @ x
        for factor, should_grow in ((0.97, False), (1.03, True)):
            dt = factor * dt_max
            x = integrate(euler_step, f, np.array([1.0, 0.0]), 3000 * dt, 3000)
            grew = np.linalg.norm(x) > 1.0
            assert grew == should_grow, f"dt = {factor} * limit: Euler should {'grow' if should_grow else 'decay'}"


def test_rk4_limit():
    close(rk4_amplification(-1.0), 0.375, 1e-15)
    close(abs(rk4_amplification(1j * 2.0)), abs(1 + 2j - 2 - 8j / 6 + 16 / 24), 1e-14)
    close(max_stable_dt_rk4_real(-1.0), 2.785293563405282, 1e-9)
    close(max_stable_dt_rk4_real(-50.0), 2.785293563405282 / 50, 1e-11)
    lim = max_stable_dt_rk4_real(-50.0)
    f = lambda t, x: -50.0 * x
    assert abs(integrate(rk4_step, f, np.array([1.0]), 1000 * 0.98 * lim, 1000)[0]) < 1.0
    assert abs(integrate(rk4_step, f, np.array([1.0]), 1000 * 1.02 * lim, 1000)[0]) > 1.0
