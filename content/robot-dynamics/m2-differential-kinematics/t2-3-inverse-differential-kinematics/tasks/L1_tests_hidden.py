import numpy as np


def _t_J(q, l1, l2):
    s1, c1, s12, c12 = np.sin(q[0]), np.cos(q[0]), np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def test_plan_configuration():
    close(inverse_jacobian_2r((0.0, np.pi / 2), 1.0, 1.0), [[0, 1], [-1, -1]], 1e-9)
    assert JINV_GIVEN is not None, "set JINV_GIVEN"
    close(JINV_GIVEN, [[0, 1], [-1, -1]], 1e-6)


def test_inverse_times_jacobian_is_identity():
    rng = np.random.default_rng(71)
    for _ in range(20):
        q = rng.uniform(-np.pi, np.pi, 2)
        if abs(np.sin(q[1])) < 0.1:
            continue
        l1, l2 = rng.uniform(0.2, 2.0, 2)
        Ji = np.asarray(inverse_jacobian_2r(q, l1, l2))
        close(Ji @ _t_J(q, l1, l2), np.eye(2), 1e-9)


def test_raises_at_singularity():
    for q2 in [0.0, np.pi]:
        try:
            inverse_jacobian_2r((0.4, q2), 1.0, 1.0)
        except ValueError:
            continue
        raise AssertionError(f"expected ValueError at q2 = {q2}")


def test_does_not_call_numeric_inverse():
    _orig = np.linalg.inv

    def _blocked(*a, **k):
        raise AssertionError("derive the inverse by hand: np.linalg.inv is not allowed here")
    np.linalg.inv = _blocked
    try:
        close(inverse_jacobian_2r((0.3, 1.1), 0.8, 0.6), _orig(_t_J((0.3, 1.1), 0.8, 0.6)), 1e-9)
    finally:
        np.linalg.inv = _orig
