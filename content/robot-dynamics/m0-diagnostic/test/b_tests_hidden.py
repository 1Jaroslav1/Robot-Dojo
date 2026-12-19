import numpy as np

P = dict(m=1.0, l=1.0, g=9.81, c=0.2)          # graded case: theta0 = 2.5 rad, omega0 = 0
E_REF = 7.28473984912634                       # energy at t = 5 s, RK4 with 40 000 steps


def test_energy_formula():
    close(energy(np.pi, 0.0, 1.0, 1.0, 9.81), 2 * 9.81, 1e-12)
    close(energy(0.0, 2.0, 1.0, 0.5, 9.81), 0.5, 1e-12)
    close(energy(np.array([0.0, np.pi / 2]), np.array([1.0, 0.0]), 2.0, 1.0, 9.81), [1.0, 2 * 9.81], 1e-12)


def test_rhs():
    s = np.array([0.5, 1.5, 0.3])
    d = np.asarray(pendulum_rhs(0.0, s, 2.0, 0.5, 9.81, 0.4), float)
    close(d, [1.5, -(9.81 / 0.5) * np.sin(0.5) - 0.4 * 1.5 / (2.0 * 0.25), 0.4 * 1.5**2], 1e-12)


def test_energy_rate_is_minus_damper_power():
    rng = np.random.default_rng(1011)
    for _ in range(10):
        m, l, c = rng.uniform(0.2, 3), rng.uniform(0.2, 2), rng.uniform(0, 1)
        s = np.array([rng.uniform(-3, 3), rng.uniform(-5, 5), 0.0])
        close(energy_rate(s, m, l, 9.81, c), -c * s[1] ** 2, 1e-10)
        # and it is the true time derivative of energy along the flow
        h = 1e-6
        f = lambda t, x: pendulum_rhs(t, x, m, l, 9.81, c)
        sp, sm = s + h * f(0, s), s - h * f(0, s)
        num = (energy(sp[0], sp[1], m, l, 9.81) - energy(sm[0], sm[1], m, l, 9.81)) / (2 * h)
        close(energy_rate(s, m, l, 9.81, c), num, 1e-5)


def test_rk4_step_count_and_accuracy():
    calls = [0]

    def f(t, s):
        calls[0] += 1
        return np.array([-s[0]])

    x = np.asarray(rk4(f, np.array([1.0]), 1.0, 10), float)
    assert calls[0] == 40, "4 evaluations per RK4 step"
    close(x, [np.exp(-1.0)], 1e-6)


def test_energy_at_5s_graded_case():
    E = energy_at(5.0, 2000, 2.5, 0.0, **P)
    close(E, E_REF, 1e-8)
    E0 = energy(2.5, 0.0, P["m"], P["l"], P["g"])
    assert E < E0, "a damped pendulum loses energy"


def test_energy_balance_with_dissipated_work():
    rng = np.random.default_rng(1012)
    for _ in range(3):
        m, l, c = rng.uniform(0.5, 2), rng.uniform(0.3, 1.5), rng.uniform(0.05, 0.5)
        th0, om0 = rng.uniform(-3, 3), rng.uniform(-3, 3)
        f = lambda t, s: pendulum_rhs(t, s, m, l, 9.81, c)
        s = np.asarray(rk4(f, np.array([th0, om0, 0.0]), 5.0, 2000), float)
        E0, E1 = energy(th0, om0, m, l, 9.81), energy(s[0], s[1], m, l, 9.81)
        close(E0 - E1 - s[2], 0.0, 1e-8)


def test_undamped_energy_conserved_at_large_amplitude():
    E0 = energy(3.0, 0.0, 1.0, 1.0, 9.81)
    close(energy_at(5.0, 2000, 3.0, 0.0, 1.0, 1.0, 9.81, 0.0), E0, 1e-7)


def test_observed_order_is_four():
    p = observed_order(5.0, 800, 2.5, 0.0, **P)
    assert 3.6 < p < 4.4, f"observed order {p:.2f}, expected about 4"
