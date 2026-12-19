import numpy as np

_Rz90 = np.array([[0.0, -1, 0], [1, 0, 0], [0, 0, 1]])


def _rand_rot(rng):
    A = rng.normal(size=(3, 3))
    Q, R = np.linalg.qr(A)
    Q = Q @ np.diag(np.sign(np.diag(R)))
    if np.linalg.det(Q) < 0:
        Q[:, 0] *= -1
    return Q


def test_plan_example():
    T = make_T(_Rz90, [1.0, 2.0, 3.0])
    close(transform_point(T, [1.0, 0.0, 0.0]), [1.0, 3.0, 3.0], 1e-12)
    close(transform_point(T, [0.0, 1.0, 0.0]), [0.0, 2.0, 3.0], 1e-12)


def test_make_T_layout():
    rng = np.random.default_rng(51)
    C, r = _rand_rot(rng), rng.normal(size=3)
    T = np.asarray(make_T(C, r), float)
    close(T.shape, (4, 4), 0)
    close(T[:3, :3], C, 0)
    close(T[:3, 3], r, 0)
    close(T[3], [0, 0, 0, 1], 0)


def test_pure_translation():
    T = make_T(np.eye(3), [0.5, -1.0, 2.0])
    close(transform_point(T, [0.0, 0.0, 0.0]), [0.5, -1.0, 2.0], 1e-15)


def test_output_is_3_vector():
    T = make_T(_Rz90, [0.0, 0.0, 0.0])
    p = np.asarray(transform_point(T, [1.0, 2.0, 3.0]), float)
    close(p.shape, (3,), 0)


def test_random_transforms():
    rng = np.random.default_rng(52)
    for _ in range(20):
        C, r, p = _rand_rot(rng), rng.normal(size=3), rng.normal(size=3)
        close(transform_point(make_T(C, r), p), C @ p + r, 1e-12)
