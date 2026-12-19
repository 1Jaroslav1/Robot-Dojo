import numpy as np


class _Forbid:
    NAMES = ("matrix_rank", "pinv", "lstsq")

    def __enter__(self):
        self.saved = {n: getattr(np.linalg, n) for n in self.NAMES}
        for n in self.NAMES:
            def stop(*a, _n=n, **k):
                raise AssertionError(f"np.linalg.{_n} is not allowed: build the null space from the SVD")
            setattr(np.linalg, n, stop)

    def __exit__(self, *exc):
        for n, f in self.saved.items():
            setattr(np.linalg, n, f)
        return False


def _orth(rng, n):
    Q, R = np.linalg.qr(rng.normal(size=(n, n)))
    return Q * np.sign(np.diag(R))


def _fk(q, L):
    phi = np.cumsum(q)
    return np.array([np.sum(L * np.cos(phi)), np.sum(L * np.sin(phi))])


def _check_basis(A, N, k, tol=1e-10):
    N = np.asarray(N, float)
    assert N.shape == (A.shape[1], k), f"null space shape {N.shape}, expected {(A.shape[1], k)}"
    close(A @ N, np.zeros((A.shape[0], k)), tol)
    close(N.T @ N, np.eye(k), 1e-12)


def test_rank_deficient_shapes():
    rng = np.random.default_rng(1001)
    for m, n, r in ((2, 3, 1), (4, 4, 2), (3, 7, 3), (7, 3, 2), (5, 5, 0)):
        A = rng.normal(size=(m, r)) @ rng.normal(size=(r, n))
        with _Forbid():
            N = null_space(A)
        _check_basis(A, N, n - r)


def test_full_rank_and_zero():
    rng = np.random.default_rng(1002)
    with _Forbid():
        N = np.asarray(null_space(rng.normal(size=(4, 4))), float)
        Z = np.asarray(null_space(np.zeros((3, 5))), float)
    assert N.shape == (4, 0), "full rank: empty basis of shape (4, 0)"
    _check_basis(np.zeros((3, 5)), Z, 5)


def test_near_singular_and_tol():
    rng = np.random.default_rng(1003)
    U, V = _orth(rng, 4), _orth(rng, 4)
    A = U @ np.diag([3.0, 1.0, 1e-7, 1e-18]) @ V.T
    with _Forbid():
        N_def = null_space(A)
        N_tol = null_space(A, tol=1e-5)
        N_tiny = null_space(A, tol=1e-30)
    _check_basis(A, N_def, 1, 1e-12)
    close(abs(np.asarray(N_def, float)[:, 0] @ V[:, 3]), 1.0, 1e-9)
    _check_basis(A, N_tol, 2, 1e-6)
    assert np.asarray(N_tiny, float).shape == (4, 0)


def test_skew_matrix_null_space_is_the_axis():
    rng = np.random.default_rng(1004)
    for _ in range(10):
        w = rng.normal(size=3)
        S = np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]])
        with _Forbid():
            N = np.asarray(null_space(S), float)
        assert N.shape == (3, 1), "[w]x has rank 2"
        close(abs(N[:, 0] @ w) / np.linalg.norm(w), 1.0, 1e-12)


def test_jacobian_3r_against_central_differences():
    rng = np.random.default_rng(1005)
    h = 1e-6
    for _ in range(20):
        q, L = rng.uniform(-np.pi, np.pi, 3), rng.uniform(0.2, 1.0, 3)
        J = np.asarray(jacobian_3r(q, L), float)
        assert J.shape == (2, 3)
        Jfd = np.column_stack([(_fk(q + h * e, L) - _fk(q - h * e, L)) / (2 * h) for e in np.eye(3)])
        close(J, Jfd, 1e-8)


def test_self_motion_keeps_the_hand_still():
    rng = np.random.default_rng(1006)
    for _ in range(10):
        q, L = rng.uniform(-2.5, 2.5, 3), rng.uniform(0.3, 1.0, 3)
        N = np.asarray(self_motion(q, L), float)
        assert N.shape == (3, 1), "a non-singular planar 3R arm has one self-motion direction"
        n = N[:, 0]
        for eps in (1e-2, 1e-3):
            d = np.linalg.norm(_fk(q + eps * n, L) - _fk(q, L))
            assert d < 3 * eps**2 * np.sum(L), f"moving along the null space moved the hand by {d:.1e} (first order)"


def test_stretched_arm_is_singular():
    L = np.array([0.5, 0.4, 0.3])
    N = np.asarray(self_motion(np.array([0.7, 0.0, 0.0]), L), float)
    assert N.shape == (3, 2), "stretched arm: J has rank 1, so the null space is 2-D"
    q = np.array([0.7, 1e-9, -1e-9])
    assert np.asarray(self_motion(q, L), float).shape == (3, 1), "default tol: still rank 2"
    assert np.asarray(self_motion(q, L, tol=1e-6), float).shape == (3, 2), "tol = 1e-6: treat as singular"
