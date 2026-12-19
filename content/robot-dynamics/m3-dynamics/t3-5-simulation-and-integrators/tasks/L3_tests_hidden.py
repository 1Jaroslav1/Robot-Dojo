import numpy as np

_R35L3_BASE = dict(m=1.0, l=0.8, viscous=0.0, coulomb=0.0, q_min=-10.0, q_max=10.0, k=0.0, c=0.0)


def test_friction_values():
    for qd in (-3.0, -0.004, 0.0, 0.002, 1.5):
        close(friction_torque(qd, 0.3, 0.2), -0.3 * qd - 0.2 * np.tanh(qd / 0.01), 1e-12)
        close(friction_torque(qd, 0.3, 0.2, eps=0.1), -0.3 * qd - 0.2 * np.tanh(qd / 0.1), 1e-12)


def test_limit_values():
    close(limit_torque(1.1, 0.5, -1.0, 1.0, 100.0, 2.0), -100.0 * 0.1 - 2.0 * 0.5, 1e-12)
    close(limit_torque(-1.2, -0.5, -1.0, 1.0, 100.0, 2.0), -100.0 * (-0.2) + 2.0 * 0.5, 1e-12)
    close(limit_torque(0.9, 3.0, -1.0, 1.0, 100.0, 2.0), 0.0, 1e-12)


def test_friction_dissipates():
    p = dict(_R35L3_BASE, viscous=0.2, coulomb=0.1)
    Q, QD = simulate(1.2, 0.0, 0.001, 3000, p)
    Q = np.asarray(Q, float); QD = np.asarray(QD, float)
    E = 0.5 * p["m"] * p["l"] ** 2 * QD ** 2 + p["m"] * 9.81 * p["l"] * (1 - np.cos(Q))
    assert E[-1] < 0.6 * E[0], f"energy should fall: {E[0]:.3f} -> {E[-1]:.3f}"
    Es = E[::100]
    assert np.all(np.diff(Es) < 0.01 * E[0]), "energy must not grow with friction"


def test_frictionless_keeps_energy():
    Q, QD = simulate(1.2, 0.0, 0.001, 3000, _R35L3_BASE)
    Q = np.asarray(Q, float); QD = np.asarray(QD, float)
    E = 0.5 * 0.64 * QD ** 2 + 9.81 * 0.8 * (1 - np.cos(Q))
    assert np.max(np.abs(E / E[0] - 1)) < 0.01, "without friction the energy should stay (semi-implicit Euler)"


def test_limit_stops_the_joint():
    p = dict(_R35L3_BASE, q_min=-0.6, q_max=0.6, k=2000.0, c=20.0)
    Q, QD = simulate(0.0, 4.0, 0.001, 2000, p)
    Q = np.asarray(Q, float)
    assert Q.max() > 0.6, "the joint should reach the limit"
    assert Q.max() < 0.75, f"penetration too deep: max q = {Q.max():.3f}"
    assert Q[-1] < 0.6, "the limit should push the joint back"
