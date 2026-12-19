import numpy as np


def _brute(a1, d1, a2, d2):
    """Grid search over (s, t) with a shrinking window: a brute-force minimiser, no formula."""
    c = np.zeros(2)
    W = 200.0
    g = np.linspace(-1, 1, 41)
    S, T = np.meshgrid(g, g, indexing="ij")
    best = np.inf
    for _ in range(80):
        s = c[0] + W * S
        t = c[1] + W * T
        P = a1[None, None] + s[..., None] * d1 - a2[None, None] - t[..., None] * d2
        f = np.sum(P * P, -1)
        i = np.unravel_index(np.argmin(f), f.shape)
        best = min(best, f[i])
        c = np.array([s[i], t[i]])
        W *= 0.6
    return np.sqrt(best)


def _on_line(p, a, d):
    p, a, d = (np.asarray(v, float) for v in (p, a, d))
    return np.linalg.norm(np.cross(p - a, d)) / np.linalg.norm(d)


def test_point_line_random_against_projection():
    rng = np.random.default_rng(401)
    for _ in range(300):
        p, a, d = rng.normal(size=(3, 3)) * 3
        s = ((p - a) @ d) / (d @ d)
        ref = np.linalg.norm(p - (a + s * d))
        close(point_line_distance(p, a, d), ref, 1e-10)
        close(point_line_distance(p, a, -7.0 * d), ref, 1e-10)   # direction length and sign do not matter
        close(point_line_distance(a + 2.5 * d, a, d), 0.0, 1e-12)


def test_point_line_zero_direction_raises():
    try:
        point_line_distance([1, 2, 3], [0, 0, 0], [0, 0, 0])
    except ValueError:
        return
    raise AssertionError("a zero direction must raise ValueError")


def test_skew_lines_against_brute_force():
    rng = np.random.default_rng(402)
    for _ in range(40):
        a1, d1, a2, d2 = rng.normal(size=(4, 3))
        dist, p1, p2 = line_line_closest(a1, d1, a2, d2)
        p1, p2 = np.asarray(p1, float), np.asarray(p2, float)
        close(dist, _brute(a1, d1, a2, d2), 1e-6)
        close(_on_line(p1, a1, d1), 0.0, 1e-9)
        close(_on_line(p2, a2, d2), 0.0, 1e-9)
        close(np.linalg.norm(p1 - p2), dist, 1e-9)
        close((p1 - p2) @ d1, 0.0, 1e-9)        # the common perpendicular
        close((p1 - p2) @ d2, 0.0, 1e-9)


def test_intersecting_lines():
    X = np.array([1.0, -2.0, 0.5])
    d1, d2 = np.array([1.0, 1.0, 0.0]), np.array([0.0, 1.0, 3.0])
    dist, p1, p2 = line_line_closest(X - 3 * d1, d1, X + 0.5 * d2, d2)
    close(dist, 0.0, 1e-12)
    close(p1, X, 1e-12)
    close(p2, X, 1e-12)


def test_exactly_parallel_lines():
    rng = np.random.default_rng(403)
    for _ in range(50):
        a1, d1, a2 = rng.normal(size=(3, 3))
        d2 = -2.5 * d1
        dist, p1, p2 = line_line_closest(a1, d1, a2, d2)
        p1, p2 = np.asarray(p1, float), np.asarray(p2, float)
        ref = np.linalg.norm(np.cross(a2 - a1, d1)) / np.linalg.norm(d1)
        assert np.isfinite(dist) and np.all(np.isfinite(p1)) and np.all(np.isfinite(p2)), "parallel lines gave NaN or inf"
        close(dist, ref, 1e-10)
        close(p1, a1, 1e-12)
        close(dist, _brute(a1, d1, a2, d2), 1e-6)
        close(_on_line(p1, a1, d1), 0.0, 1e-9)
        close(_on_line(p2, a2, d2), 0.0, 1e-9)
        close(np.linalg.norm(p1 - p2), dist, 1e-9)


def test_nearly_parallel_is_robust():
    # d2 differs from d1 by rounding noise; the offset has a large component along the lines
    d1 = np.array([1.0, 2.0, 2.0]) / 3.0
    d2 = d1 + np.array([1e-15, -2e-15, 3e-15])   # |d1 x d2| ~ 1e-15, below tol = 1e-12
    a1 = np.array([0.0, 0.0, 0.0])
    perp = np.array([2.0, -1.0, 0.0]) / np.sqrt(5.0)
    a2 = a1 + 100.0 * d1 + 1.0 * perp
    dist, p1, p2 = line_line_closest(a1, d1, a2, d2)
    p1, p2 = np.asarray(p1, float), np.asarray(p2, float)
    assert np.isfinite(dist) and np.all(np.isfinite(p1)) and np.all(np.isfinite(p2)), "nearly parallel lines gave NaN or inf"
    assert dist <= 1.0 + 1e-9, f"distance {dist} exceeds the parallel distance 1.0: treat |d1 x d2| ~ 0 as parallel"
    assert np.linalg.norm(p1) < 1e6, f"closest point flew off to {p1}: the division by |d1 x d2|^2 blew up"
    close(p1, a1, 1e-12)                         # the parallel branch returns p1 = a1
    close(np.linalg.norm(p1 - p2), dist, 1e-9)


def test_zero_direction_raises():
    for args in [([0, 0, 0], [0, 0, 0], [1, 0, 0], [0, 1, 0]), ([0, 0, 0], [1, 0, 0], [1, 0, 0], [0, 0, 0])]:
        try:
            line_line_closest(*args)
        except ValueError:
            continue
        raise AssertionError("a zero direction must raise ValueError")
