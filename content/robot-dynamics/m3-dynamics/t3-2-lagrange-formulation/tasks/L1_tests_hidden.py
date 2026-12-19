import numpy as np


def test_forward_dynamics_values():
    rng = np.random.default_rng(61)
    for _ in range(6):
        q, qd, tau = rng.uniform(-3, 3, 3); m, l = rng.uniform(0.2, 3, 2)
        close(pendulum_qdd(q, qd, tau, m, l), (tau - m * 9.81 * l * np.sin(q)) / (m * l * l), 1e-10)


def test_inverse_is_consistent_with_forward():
    rng = np.random.default_rng(62)
    for _ in range(6):
        q, qd, tau = rng.uniform(-3, 3, 3); m, l = rng.uniform(0.2, 3, 2)
        qdd = pendulum_qdd(q, qd, tau, m, l)
        close(pendulum_tau(q, qdd, m, l), tau, 1e-10)


def test_custom_gravity():
    close(pendulum_tau(np.pi / 2, 0.0, 1.0, 1.0, g=1.62), 1.62, 1e-12)


def test_energy_and_power_balance():
    m, l = 1.4, 0.8
    close(pendulum_energy(0.0, 0.0, m, l), -m * 9.81 * l, 1e-12)
    close(pendulum_energy(np.pi / 2, 2.0, m, l), 0.5 * m * l * l * 4.0, 1e-12)
    # dE/dt = qd * tau along the true dynamics
    q, qd, tau = 0.7, -1.3, 0.9
    qdd = pendulum_qdd(q, qd, tau, m, l)
    h = 1e-6
    dE = (pendulum_energy(q + h * qd, qd + h * qdd, m, l) - pendulum_energy(q - h * qd, qd - h * qdd, m, l)) / (2 * h)
    close(dE, qd * tau, 1e-6)
