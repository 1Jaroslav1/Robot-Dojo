import numpy as np


def test_plan_case():
    close(center_of_mass([2.0, 1.0], [[1.0, 0.0], [0.0, 3.0]]), [2 / 3, 1.0], 1e-12)


def test_random_3d_and_shape():
    rng = np.random.default_rng(701)
    for d in (1, 2, 3, 5):
        m = rng.uniform(0.1, 5.0, size=7)
        r = rng.normal(size=(7, d))
        c = np.asarray(center_of_mass(m, r), float)
        assert c.shape == (d,), f"expected shape ({d},), got {c.shape}"
        close(c, (m[:, None] * r).sum(0) / m.sum(), 1e-12)
        # the mass-weighted moment about the CoM is zero
        close((m[:, None] * (r - c)).sum(0), np.zeros(d), 1e-11)


def test_single_mass_and_translation():
    close(center_of_mass([3.0], [[1.0, -2.0, 4.0]]), [1.0, -2.0, 4.0], 1e-12)
    rng = np.random.default_rng(702)
    m = rng.uniform(0.5, 2.0, size=5)
    r = rng.normal(size=(5, 3))
    s = np.array([10.0, -3.0, 0.5])
    close(center_of_mass(m, r + s), np.asarray(center_of_mass(m, r), float) + s, 1e-12)


def test_zero_mass_raises():
    for m in ([0.0, 0.0], [1.0, -1.0]):
        try:
            center_of_mass(m, [[0.0, 0.0], [1.0, 1.0]])
        except ValueError:
            continue
        raise AssertionError("center_of_mass must raise ValueError when the total mass is not positive")


def test_momentum_and_com_velocity():
    rng = np.random.default_rng(703)
    m = rng.uniform(0.1, 3.0, size=6)
    v = rng.normal(size=(6, 3))
    p = np.asarray(total_momentum(m, v), float)
    close(p, (m[:, None] * v).sum(0), 1e-12)
    close(np.asarray(com_velocity(m, v), float) * m.sum(), p, 1e-12)
    # CoM velocity equals the time derivative of the CoM (finite difference along r + t v)
    r = rng.normal(size=(6, 3))
    h = 1e-6
    fd = (np.asarray(center_of_mass(m, r + h * v)) - np.asarray(center_of_mass(m, r - h * v))) / (2 * h)
    close(com_velocity(m, v), fd, 1e-8)
