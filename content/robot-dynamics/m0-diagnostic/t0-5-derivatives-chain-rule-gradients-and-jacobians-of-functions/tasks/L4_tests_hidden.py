import numpy as np


def _vd(d):
    return [d.val, d.der]


def test_arithmetic_with_duals_and_numbers():
    x = Dual(2.0, 1.0)
    close(_vd(x + 3.0), [5, 1], 1e-15)
    close(_vd(3.0 + x), [5, 1], 1e-15)
    close(_vd(x - 5.0), [-3, 1], 1e-15)
    close(_vd(5.0 - x), [3, -1], 1e-15)
    close(_vd(4.0 * x), [8, 4], 1e-15)
    close(_vd(x * x * x), [8, 12], 1e-15)
    close(_vd(-x), [-2, -1], 1e-15)
    close(_vd(1.0 / x), [0.5, -0.25], 1e-15)
    close(_vd(x / 4.0), [0.5, 0.25], 1e-15)
    close(_vd(Dual(1.0, 2.0) / Dual(2.0, 1.0)), [0.5, 0.75], 1e-15)  # (der*c - val*d)/c^2 = (2*2 - 1*1)/4


def test_elementary_functions():
    rng = np.random.default_rng(531)
    for a in rng.uniform(-3, 3, size=10):
        close(_vd(sin(Dual(a, 1.0))), [np.sin(a), np.cos(a)], 1e-15)
        close(_vd(cos(Dual(a, 1.0))), [np.cos(a), -np.sin(a)], 1e-15)
        close(_vd(exp(Dual(a, 1.0))), [np.exp(a), np.exp(a)], 1e-12)
    close(sin(0.5), np.sin(0.5), 1e-15)
    close(exp(1.0), np.e, 1e-15)


def test_chain_rule_composition():
    # d/dx exp(sin(x) * x) = exp(sin x * x) * (cos x * x + sin x)
    for a in (0.3, -1.2, 2.5):
        d = exp(sin(Dual(a, 1.0)) * Dual(a, 1.0))
        ref = np.exp(np.sin(a) * a) * (np.cos(a) * a + np.sin(a))
        close(d.der, ref, 1e-12 * max(1.0, abs(ref)))


def test_jacobian_2r_exact():
    rng = np.random.default_rng(532)
    for _ in range(20):
        q = rng.uniform(-np.pi, np.pi, size=2)
        l1, l2 = rng.uniform(0.3, 1.5, size=2)
        s1, c1, s12, c12 = np.sin(q[0]), np.cos(q[0]), np.sin(q.sum()), np.cos(q.sum())
        Jref = [[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]]
        J = np.asarray(jacobian_ad(lambda z: fk_2r(z, l1, l2), q), float)
        assert J.shape == (2, 2)
        close(J, Jref, 1e-14)


def test_beats_finite_differences():
    # f = exp(10 x0) / x1 : finite differences cannot reach 1e-13 relative accuracy here
    f = lambda z: [exp(10.0 * z[0]) / z[1], z[0] * z[1] - 3.0]
    x = np.array([1.0, 0.5])
    J = np.asarray(jacobian_ad(f, x), float)
    e = np.exp(10.0)
    Jref = np.array([[10 * e / 0.5, -e / 0.25], [0.5, 1.0]])
    assert J.shape == (2, 2)
    rel = np.max(np.abs(J - Jref) / np.abs(Jref))
    assert rel < 1e-13, f"forward-mode AD should be exact to rounding, relative error {rel:.1e}"


def test_non_square_and_constant_output():
    f = lambda z: [z[0] * z[1] * z[2], 7.0, cos(z[2])]
    J = np.asarray(jacobian_ad(f, np.array([1.0, 2.0, 0.5])), float)
    close(J, [[1.0, 0.5, 2.0], [0, 0, 0], [0, 0, -np.sin(0.5)]], 1e-15)
