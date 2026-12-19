import numpy as np


def test_sixty_degrees():
    close(bottom_speed(1.0, np.pi / 3), np.sqrt(9.81), 1e-9)
    close(bottom_tension(1.0, 1.0, np.pi / 3), 2 * 9.81, 1e-9)
    close(bottom_tension(2.0, 0.5, np.pi / 2, g=10.0), 60.0, 1e-9)
    close(bottom_speed(0.7, 0.0), 0.0, 1e-12)


def test_simulation_shapes_and_energy():
    t, th, om = simulate_pendulum(0.8, 1.0, 9.81, 1e-3, 2.0)
    t, th, om = (np.asarray(a, float) for a in (t, th, om))
    assert th.shape == (2001,) and om.shape == (2001,) and t.shape == (2001,), "expected 2001 samples"
    close(t[[0, -1]], [0.0, 2.0], 1e-12)
    close([th[0], om[0]], [1.0, 0.0], 0.0)
    E = 0.5 * 0.8 ** 2 * om ** 2 - 9.81 * 0.8 * np.cos(th)
    close(E - E[0], np.zeros_like(E), 1e-8)
    # small-angle check: period 2*pi*sqrt(l/g)
    t, th, om = simulate_pendulum(1.0, 1e-3, 9.81, 1e-3, 2 * np.pi / np.sqrt(9.81))
    close(np.asarray(th)[-1], 1e-3, 1e-8)


def test_measure_bottom_matches_analytic():
    rng = np.random.default_rng(721)
    cases = [(1.0, 1.0, np.pi / 3)] + [(rng.uniform(0.2, 3), rng.uniform(0.3, 2.0), rng.uniform(0.2, 2.8)) for _ in range(3)]
    for m, l, th0 in cases:
        v, S = measure_bottom(m, l, th0)
        close(v, bottom_speed(l, th0), 1e-4 * max(1, bottom_speed(l, th0)))
        close(S, bottom_tension(m, l, th0), 1e-4 * bottom_tension(m, l, th0))
    # negative release angle swings the other way, same speed
    close(measure_bottom(1.0, 1.0, -np.pi / 3)[0], np.sqrt(9.81), 1e-4)


def _cartesian_energy(s, m1, m2, l1, l2, g):
    t1, t2, w1, w2 = s
    p1 = np.array([l1 * np.sin(t1), -l1 * np.cos(t1)])
    p2 = p1 + np.array([l2 * np.sin(t2), -l2 * np.cos(t2)])
    v1 = np.array([l1 * np.cos(t1) * w1, l1 * np.sin(t1) * w1])
    v2 = v1 + np.array([l2 * np.cos(t2) * w2, l2 * np.sin(t2) * w2])
    return 0.5 * m1 * v1 @ v1 + 0.5 * m2 * v2 @ v2 + m1 * g * p1[1] + m2 * g * p2[1]


def test_double_pendulum_energy_random_states():
    rng = np.random.default_rng(722)
    for _ in range(30):
        s = rng.uniform([-np.pi, -np.pi, -5, -5], [np.pi, np.pi, 5, 5])
        m1, m2, l1, l2 = rng.uniform(0.2, 3.0, size=4)
        close(double_pendulum_energy(s, m1, m2, l1, l2), _cartesian_energy(s, m1, m2, l1, l2, 9.81), 1e-10)
    close(double_pendulum_energy([0, 0, 0, 0], 1, 1, 1, 1, g=10.0), -30.0, 1e-12)


def _dp_rhs(s, m1, m2, l1, l2, g):
    t1, t2, w1, w2 = s
    d = t1 - t2
    den = 2 * m1 + m2 - m2 * np.cos(2 * d)
    a1 = (-g * (2 * m1 + m2) * np.sin(t1) - m2 * g * np.sin(t1 - 2 * t2)
          - 2 * np.sin(d) * m2 * (w2 ** 2 * l2 + w1 ** 2 * l1 * np.cos(d))) / (l1 * den)
    a2 = (2 * np.sin(d) * (w1 ** 2 * l1 * (m1 + m2) + g * (m1 + m2) * np.cos(t1)
          + w2 ** 2 * l2 * m2 * np.cos(d))) / (l2 * den)
    return np.array([w1, w2, a1, a2])


def test_double_pendulum_energy_conserved_along_motion():
    p = (1.0, 0.7, 1.0, 0.8, 9.81)
    s = np.array([2.0, -1.0, 0.0, 1.5])     # chaotic regime
    dt = 5e-4
    E0 = double_pendulum_energy(s, *p)
    worst = 0.0
    for k in range(3000):
        k1 = _dp_rhs(s, *p)
        k2 = _dp_rhs(s + 0.5 * dt * k1, *p)
        k3 = _dp_rhs(s + 0.5 * dt * k2, *p)
        k4 = _dp_rhs(s + dt * k3, *p)
        s = s + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if k % 100 == 0:
            worst = max(worst, abs(double_pendulum_energy(s, *p) - E0))
    assert worst < 1e-6, f"energy drift {worst:.2e} along the true motion: check the coupling term m2 l1 l2 w1 w2 cos(theta1 - theta2)"
