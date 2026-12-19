import numpy as np


def test_plan_value():
    close(solve_linear(-2.0, 3.0, 1.0), 3 * np.exp(-2.0), 1e-12)


def test_array_times_and_growth():
    t = np.linspace(0, 2, 7)
    close(solve_linear(-2.0, 3.0, t), 3 * np.exp(-2 * t), 1e-12)
    close(solve_linear(0.5, -1.0, t), -np.exp(0.5 * t), 1e-12)
    close(solve_linear(0.0, 4.0, t), 4 * np.ones(7), 1e-12)


def test_satisfies_the_ode():
    rng = np.random.default_rng(601)
    h = 1e-6
    for _ in range(10):
        a, x0, t = rng.uniform(-3, 1), rng.uniform(-2, 2), rng.uniform(0, 3)
        xd = (solve_linear(a, x0, t + h) - solve_linear(a, x0, t - h)) / (2 * h)
        close(xd, a * solve_linear(a, x0, t), 1e-6)


def test_time_to_fraction():
    close(time_to_fraction(-2.0, 0.5), np.log(2) / 2, 1e-12)
    rng = np.random.default_rng(602)
    for _ in range(10):
        a, frac = rng.uniform(-5, -0.1), rng.uniform(0.01, 0.99)
        close(solve_linear(a, 1.0, time_to_fraction(a, frac)), frac, 1e-12)


def test_euler_values():
    close(euler_linear(-2.0, 3.0, 1.0, 2), 0.0, 1e-12)          # factor 1 - 2*0.5 = 0
    close(euler_linear(-2.0, 3.0, 1.0, 4), 0.1875, 1e-12)
    close(euler_linear(-2.0, 3.0, 1.0, 8), 3 * 0.75 ** 8, 1e-12)
    close(euler_linear(-50.0, 1.0, 1.0, 20), (-1.5) ** 20, 1e-6 * 1.5 ** 20)  # dt = 0.05: unstable


def test_euler_first_order():
    exact = 3 * np.exp(-2.0)
    e1 = abs(euler_linear(-2.0, 3.0, 1.0, 1000) - exact)
    e2 = abs(euler_linear(-2.0, 3.0, 1.0, 2000) - exact)
    close(e1 / e2, 2.0, 0.01)
