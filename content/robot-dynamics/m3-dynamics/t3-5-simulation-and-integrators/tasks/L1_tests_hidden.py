import numpy as np


def _r35l1_ref(q0, qd0, dt, n, l, g):
    Q = np.zeros(n + 1); QD = np.zeros(n + 1); Q[0], QD[0] = q0, qd0
    for k in range(n):
        Q[k + 1] = Q[k] + dt * QD[k]
        QD[k + 1] = QD[k] - dt * g / l * np.sin(Q[k])
    return Q, QD


def test_energy_function():
    close(pendulum_energy(0.0, 0.0), -9.81, 1e-12)
    close(pendulum_energy(np.pi / 2, 2.0, l=0.5), 0.5 * 0.25 * 4.0, 1e-12)
    close(pendulum_energy(np.array([0.0, np.pi]), np.array([0.0, 0.0])), [-9.81, 9.81], 1e-12)


def test_trajectory_matches_reference():
    for q0, qd0, dt, l in ((1.0, 0.0, 0.01, 1.0), (-0.4, 2.0, 0.005, 0.7)):
        Q, QD = explicit_euler_pendulum(q0, qd0, dt, 300, l=l)
        Qr, QDr = _r35l1_ref(q0, qd0, dt, 300, l, 9.81)
        close(Q, Qr, 1e-10)
        close(QD, QDr, 1e-10)


def test_energy_grows():
    Q, QD = explicit_euler_pendulum(1.0, 0.0, 0.01, 1000)
    E = 9.81 + np.asarray(pendulum_energy(np.asarray(Q), np.asarray(QD)))   # energy above the lowest point
    assert E[-1] > 1.2 * E[0], f"explicit Euler should gain energy: {E[0]:.3f} -> {E[-1]:.3f}"
