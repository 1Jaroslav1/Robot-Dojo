import numpy as np


def test_closed_forms():
    close(rod_inertia_center(2.0, 1.0), 1 / 6, 1e-12)
    close(rod_inertia_end(2.0, 1.0), 2 / 3, 1e-12)
    close(rod_inertia_end(3.0, 0.4), 3.0 * 0.16 / 3, 1e-12)


def test_midpoint_small_n_exact_values():
    # n = 1: the whole mass sits at the rod centre
    close(rod_inertia_midpoint(2.0, 1.0, 0.0, 1), 2.0 * 0.25, 1e-12)
    close(rod_inertia_midpoint(2.0, 1.0, 0.5, 1), 0.0, 1e-12)
    # n = 2: two halves at x = 0.25 and 0.75
    close(rod_inertia_midpoint(2.0, 1.0, 0.0, 2), 0.0625 + 0.5625, 1e-12)
    close(rod_inertia_midpoint(2.0, 1.0, 0.5, 2), 2 * 0.0625, 1e-12)


def test_midpoint_converges_second_order():
    rng = np.random.default_rng(711)
    for _ in range(5):
        m, L = rng.uniform(0.5, 5.0), rng.uniform(0.2, 2.0)
        p = rng.uniform(-0.5, 1.5) * L
        exact = rod_inertia_center(m, L) + m * (p - L / 2) ** 2
        errs = [exact - rod_inertia_midpoint(m, L, p, n) for n in (10, 20, 40)]
        close(errs[0] / errs[1], 4.0, 1e-6)
        close(errs[1] / errs[2], 4.0, 1e-6)
        # the midpoint error is exactly m L^2 / (12 n^2)
        close(errs[2], m * L ** 2 / (12 * 40 ** 2), 1e-12)
        close(rod_inertia_midpoint(m, L, p, 100000), exact, 1e-8 * max(1.0, exact))


def test_steiner_matches_both_ways():
    rng = np.random.default_rng(712)
    for _ in range(10):
        m, L = rng.uniform(0.1, 10.0), rng.uniform(0.1, 3.0)
        close(parallel_axis(rod_inertia_center(m, L), m, L / 2), rod_inertia_end(m, L), 1e-12)
        d = rng.uniform(-2, 2)
        close(parallel_axis(1.3, m, d), 1.3 + m * d * d, 1e-12)
    close(rod_inertia_end(2.0, 1.0) / rod_inertia_center(2.0, 1.0), 4.0, 1e-12)
