import numpy as np


def _R(axis, a):
    c, s = np.cos(a), np.sin(a)
    if axis == "x":
        return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)
    if axis == "y":
        return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], float)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def _C(chi):
    return _R("z", chi[0]) @ _R("y", chi[1]) @ _R("x", chi[2])


def test_E_at_zero():
    close(E_zyx([0.0, 0.0, 0.0]), [[0, 0, 1], [0, 1, 0], [1, 0, 0]], 1e-12)


def test_finite_difference_inertial_omega():
    rng = np.random.default_rng(111)
    h = 1e-6
    for _ in range(15):
        chi = rng.uniform([-np.pi, -1.4, -np.pi], [np.pi, 1.4, np.pi])
        chid = rng.normal(size=3)
        Cdot = (_C(chi + h * chid) - _C(chi - h * chid)) / (2 * h)
        W = Cdot @ _C(chi).T
        omega = np.array([W[2, 1], W[0, 2], W[1, 0]])
        close(np.asarray(E_zyx(chi), float) @ chid, omega, 1e-7)


def test_euler_rates_inverts_E():
    rng = np.random.default_rng(112)
    for _ in range(10):
        chi = rng.uniform([-np.pi, -1.3, -np.pi], [np.pi, 1.3, np.pi])
        w = rng.normal(size=3)
        close(np.asarray(E_zyx(chi), float) @ np.asarray(euler_rates(chi, w), float), w, 1e-10)


def test_singular_at_pitch_90():
    for y in (np.pi / 2, -np.pi / 2):
        E = np.asarray(E_zyx([0.4, y, -0.7]), float)
        close(np.linalg.det(E), 0.0, 1e-12)
        assert np.linalg.matrix_rank(E, tol=1e-9) == 2, "E should have rank 2 at pitch +-90 deg"


def test_singularity_flag():
    assert is_singular_zyx([0.1, np.pi / 2, 0.2])
    assert is_singular_zyx([0.0, -np.pi / 2, 1.0])
    assert not is_singular_zyx([0.1, 0.3, 0.2])
    assert not is_singular_zyx([np.pi / 2, 0.0, np.pi / 2]), "only pitch matters"
