import numpy as np


def test_jac_polar_known():
    close(jac_polar(1.0, 0.0), [[1, 0], [0, 1]], 1e-12)
    close(jac_polar(2.0, np.pi / 2), [[0, -2], [1, 0]], 1e-12)


def test_jac_polar_random_vs_reference():
    rng = np.random.default_rng(511)
    for _ in range(20):
        r, phi = rng.uniform(0.1, 3.0), rng.uniform(-np.pi, np.pi)
        c, s = np.cos(phi), np.sin(phi)
        close(jac_polar(r, phi), [[c, -r * s], [s, r * c]], 1e-12)


def test_determinant_is_r():
    rng = np.random.default_rng(512)
    for _ in range(10):
        r, phi = rng.uniform(0.0, 3.0), rng.uniform(-np.pi, np.pi)
        close(np.linalg.det(np.asarray(jac_polar(r, phi), float)), r, 1e-12)


def test_central_diff_matches_analytic():
    rng = np.random.default_rng(513)
    for _ in range(20):
        p = np.array([rng.uniform(0.1, 3.0), rng.uniform(-np.pi, np.pi)])
        J = np.asarray(central_diff_jacobian(polar_to_cartesian, p), float)
        assert J.shape == (2, 2), f"expected shape (2, 2), got {J.shape}"
        close(J, jac_polar(*p), 1e-6)


def test_non_square_shape():
    # f: R^3 -> R^2, Jacobian must be 2x3 (rows = outputs, columns = inputs)
    f = lambda x: np.array([x[0] * x[1], np.sin(x[2]) + x[0] ** 2])
    x = np.array([0.5, -1.0, 0.3])
    J = np.asarray(central_diff_jacobian(f, x), float)
    close(J, [[-1.0, 0.5, 0.0], [1.0, 0.0, np.cos(0.3)]], 1e-8)


def test_uses_central_not_forward():
    # for f(x) = x^3 at x = 1 with h = 1e-2: central gives 3 + h^2 = 3.0001, forward gives 3.0301
    f = lambda x: np.array([x[0] ** 3])
    J = np.asarray(central_diff_jacobian(f, np.array([1.0]), h=1e-2), float)
    close(J, [[3.0001]], 1e-9)


def test_calls_f_2n_times():
    calls = [0]

    def f(x):
        calls[0] += 1
        return np.array([np.sum(x ** 2), x[0]])

    central_diff_jacobian(f, np.arange(4.0))
    assert calls[0] == 8, f"central differences need 2n = 8 calls of f, you made {calls[0]}"
