import numpy as np


def _cross(a, b):
    return np.array([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]])


def test_plan_example_values():
    a, b = np.array([1.0, 2, 2]), np.array([2.0, 0, 1])
    close(cross(a, b), [2, 3, -4], 1e-12)
    close(angle(a, b), np.arccos(4 / (3 * np.sqrt(5))), 1e-12)
    close(project(a, b), 0.8 * b, 1e-12)


def test_cross_without_np_cross():
    _orig = np.cross

    def _blocked(*args, **kwargs):
        raise AssertionError("write the cross product out component by component: np.cross is not allowed here")
    np.cross = _blocked
    try:
        rng = np.random.default_rng(101)
        for _ in range(200):
            a, b = rng.normal(size=3), rng.normal(size=3)
            close(cross(a, b), _cross(a, b), 1e-12)
    finally:
        np.cross = _orig


def test_cross_properties():
    rng = np.random.default_rng(102)
    for _ in range(200):
        a, b, c = rng.normal(size=(3, 3))
        axb = np.asarray(cross(a, b), float)
        close(axb @ a, 0.0, 1e-12)                       # perpendicular to a
        close(axb @ b, 0.0, 1e-12)                       # perpendicular to b
        close(axb, -np.asarray(cross(b, a), float), 1e-12)  # anti-commutative
        close(np.asarray(cross(a, a), float), np.zeros(3), 0)
        # scalar triple product = det [a b c]
        close(axb @ c, np.linalg.det(np.column_stack([a, b, c])), 1e-10)


def test_angle_reference_and_range():
    rng = np.random.default_rng(103)
    for _ in range(300):
        a, b = rng.normal(size=3), rng.normal(size=3) * rng.uniform(0.01, 100)
        ref = np.arctan2(np.linalg.norm(_cross(a, b)), a @ b)
        th = angle(a, b)
        close(th, ref, 1e-12)
        assert 0.0 <= th <= np.pi


def test_angle_parallel_and_antiparallel_exact():
    a = np.array([0.3, -1.2, 2.0])
    close(angle(a, 5 * a), 0.0, 1e-15)
    close(angle(a, -0.5 * a), np.pi, 1e-15)


def test_angle_small_angles_accurate():
    # arccos(a.b / (|a||b|)) loses about half the digits here; atan2(|a x b|, a.b) does not
    for th in [1e-5, 1e-7, 3e-8]:
        a = np.array([1.0, 0.0, 0.0])
        b = 7.0 * np.array([np.cos(th), np.sin(th), 0.0])
        got = angle(a, b)
        assert abs(got - th) <= 1e-6 * th, f"angle {th:g}: got {got!r}, relative error {abs(got - th) / th:.2g}"


def test_angle_zero_vector_raises():
    for a, b in [([0, 0, 0], [1, 2, 3]), ([1, 2, 3], [0, 0, 0])]:
        try:
            angle(a, b)
        except ValueError:
            continue
        raise AssertionError("angle with a zero vector must raise ValueError")


def test_projection_properties():
    rng = np.random.default_rng(104)
    for _ in range(200):
        a, b = rng.normal(size=3), rng.normal(size=3)
        p = np.asarray(project(a, b), float)
        close(_cross(p, b), np.zeros(3), 1e-12)            # parallel to b
        close((a - p) @ b, 0.0, 1e-12)                     # remainder perpendicular to b
        close(np.asarray(project(a, 3.7 * b), float), p, 1e-12)  # length of b does not matter
    try:
        project([1, 2, 3], [0, 0, 0])
    except ValueError:
        return
    raise AssertionError("project onto the zero vector must raise ValueError")


def test_triangle_area():
    close(triangle_area([0, 0, 0], [1, 0, 0], [0, 1, 0]), 0.5, 1e-12)
    close(triangle_area([1, 1, 1], [2, 2, 2], [3, 3, 3]), 0.0, 1e-12)   # collinear
    rng = np.random.default_rng(105)
    for _ in range(100):
        p, q, r = rng.normal(size=(3, 3))
        u, v = q - p, r - p
        # Heron-free check: 0.5 |u||v| sin(angle)
        ref = 0.5 * np.sqrt(max((u @ u) * (v @ v) - (u @ v) ** 2, 0.0))
        close(triangle_area(p, q, r), ref, 1e-10)
