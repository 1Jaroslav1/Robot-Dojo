import numpy as np

_G = 9.81
_P = dict(m1=2.0, m2=1.5, l1=0.6, lc1=0.3, lc2=0.25, I1=0.06, I2=0.03)
_P2 = dict(m1=1.0, m2=3.0, l1=0.4, lc1=0.2, lc2=0.35, I1=0.01, I2=0.09)
_rng = np.random.default_rng(3)
_STATES = [(_rng.uniform(-np.pi, np.pi, 2), _rng.uniform(-2, 2, 2)) for _ in range(6)]


def _kinetic(q, dq, p):
    # independent: velocities of the two centres of mass and the link angular rates
    q1, q12 = q[0], q[0] + q[1]
    w1, w12 = dq[0], dq[0] + dq[1]
    v1 = p["lc1"] * w1 * np.array([-np.sin(q1), np.cos(q1)])
    v2 = p["l1"] * w1 * np.array([-np.sin(q1), np.cos(q1)]) + p["lc2"] * w12 * np.array([-np.sin(q12), np.cos(q12)])
    return 0.5 * (p["m1"] * v1 @ v1 + p["m2"] * v2 @ v2 + p["I1"] * w1**2 + p["I2"] * w12**2)


def _potential(q, p):
    y1 = p["lc1"] * np.sin(q[0])
    y2 = p["l1"] * np.sin(q[0]) + p["lc2"] * np.sin(q[0] + q[1])
    return _G * (p["m1"] * y1 + p["m2"] * y2)


def _M(q, p):
    return np.asarray(mass_matrix(q, p), float)


def test_mass_matrix_reproduces_kinetic_energy():
    for p in (_P, _P2):
        for q, dq in _STATES:
            M = _M(q, p)
            close(M, M.T, 1e-12)
            assert np.all(np.linalg.eigvalsh(M) > 0), "M must be positive definite"
            for v in (dq, np.array([1.0, 0]), np.array([0, 1.0]), np.array([1.0, 1.0])):
                close(0.5 * v @ M @ v, _kinetic(q, v, p), 1e-10)


def test_gravity_is_gradient_of_potential():
    eps = 1e-6
    for p in (_P, _P2):
        for q, _ in _STATES:
            grad = np.array([(_potential(q + e, p) - _potential(q - e, p)) / (2 * eps) for e in np.eye(2) * eps])
            close(np.asarray(gravity(q, p), float), grad, 1e-6)


def test_coriolis_from_lagrange():
    # b = Mdot dq - 1/2 d/dq (dq^T M dq), built from the reference kinetic energy
    eps = 1e-6
    for p in (_P, _P2):
        for q, dq in _STATES:
            Mdot = (_ref_M(q + eps * dq, p) - _ref_M(q - eps * dq, p)) / (2 * eps)
            dT = np.array([(_kinetic(q + e, dq, p) - _kinetic(q - e, dq, p)) / (2 * eps) for e in np.eye(2) * eps])
            close(np.asarray(coriolis_centrifugal(q, dq, p), float), Mdot @ dq - dT, 1e-5)


def _ref_M(q, p):
    # M recovered from the kinetic energy by polarisation
    a = 2 * _kinetic(q, np.array([1.0, 0]), p)
    d = 2 * _kinetic(q, np.array([0, 1.0]), p)
    c = _kinetic(q, np.array([1.0, 1.0]), p) - 0.5 * (a + d)
    return np.array([[a, c], [c, d]])


def test_passivity_property():
    # dq^T (Mdot - 2C) dq = 0  <=>  dq^T b = 1/2 dq^T Mdot dq
    eps = 1e-6
    for q, dq in _STATES:
        Mdot = (_M(q + eps * dq, _P) - _M(q - eps * dq, _P)) / (2 * eps)
        close(dq @ np.asarray(coriolis_centrifugal(q, dq, _P), float), 0.5 * dq @ Mdot @ dq, 1e-6)


def test_free_motion_conserves_energy():
    def f(x):
        q, dq = x[:2], x[2:]
        ddq = np.linalg.solve(_M(q, _P), -np.asarray(coriolis_centrifugal(q, dq, _P), float) - np.asarray(gravity(q, _P), float))
        return np.concatenate([dq, ddq])
    x = np.array([0.3, 0.5, 0.0, 0.0]); dt = 2e-3
    E0 = _kinetic(x[:2], x[2:], _P) + _potential(x[:2], _P)
    for _ in range(500):
        k1 = f(x); k2 = f(x + dt / 2 * k1); k3 = f(x + dt / 2 * k2); k4 = f(x + dt * k3)
        x = x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    E1 = _kinetic(x[:2], x[2:], _P) + _potential(x[:2], _P)
    close(E1, E0, 1e-6)


def test_known_value():
    M = _M(np.array([0.0, 0.0]), _P)
    # m11 = I1 + I2 + m1 lc1^2 + m2 (l1 + lc2)^2 = 0.06 + 0.03 + 0.18 + 1.5 * 0.7225
    close(M[0, 0], 1.35375, 1e-9)
    close(np.asarray(gravity(np.array([0.0, 0.0]), _P), float), [(2 * 0.3 + 1.5 * 0.6) * 9.81 + 1.5 * 0.25 * 9.81, 1.5 * 0.25 * 9.81], 1e-9)
