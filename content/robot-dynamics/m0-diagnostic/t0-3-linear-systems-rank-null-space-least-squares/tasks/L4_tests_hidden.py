import numpy as np


def _blocked(fn):
    saved = {n: getattr(np.linalg, n) for n in ["pinv", "lstsq"]}

    def _b(*args, **kwargs):
        raise AssertionError("build the pseudo-inverse from the SVD yourself: np.linalg.pinv and lstsq are blocked here")
    for n in saved:
        setattr(np.linalg, n, _b)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def _kkt(A, b, c, w):
    n, m = A.shape[1], A.shape[0]
    K = np.block([[np.diag(w), A.T], [A, np.zeros((m, m))]])
    return np.linalg.solve(K, np.concatenate([w * c, b]))[:n]


def test_full_rank_3x7():
    rng = np.random.default_rng(1201)
    for _ in range(20):
        A, b = rng.normal(size=(3, 7)), rng.normal(size=3)
        ref = np.linalg.pinv(A) @ b
        x = np.asarray(_blocked(lambda: min_norm_solution(A, b)), float)
        close(A @ x, b, 1e-10)
        close(x, ref, 1e-10)
        P = np.asarray(_blocked(lambda: null_projector(A)), float)
        close(P @ x, np.zeros(7), 1e-10)                      # minimum norm = no null-space component
        close(_blocked(lambda: pinv_svd(A)), np.linalg.pinv(A), 1e-10)


def test_projector_properties():
    rng = np.random.default_rng(1202)
    for m, n in [(3, 7), (2, 5), (4, 4)]:
        A = rng.normal(size=(m, n))
        if m == 4:
            A[3] = A[0] - A[1]                                # rank 3
        r = np.linalg.matrix_rank(A)
        P = np.asarray(_blocked(lambda: null_projector(A)), float)
        close(P, P.T, 1e-12)
        close(P @ P, P, 1e-12)
        close(A @ P, np.zeros((m, n)), 1e-12)
        close(np.trace(P), n - r, 1e-10)                      # dimension of the null space


def test_rank_deficient_consistent_system():
    rng = np.random.default_rng(1203)
    A = rng.normal(size=(3, 7))
    A[2] = A[0] + A[1]                                       # dependent row
    b = A @ rng.normal(size=7)                               # consistent right-hand side
    x = np.asarray(_blocked(lambda: min_norm_solution(A, b)), float)
    close(A @ x, b, 1e-10)
    close(x, np.linalg.pinv(A, rcond=1e-10) @ b, 1e-10)
    # A A^T is singular, so x = A^T (A A^T)^-1 b is not an option here


def test_near_singular_rows_truncated():
    rng = np.random.default_rng(1204)
    A = rng.normal(size=(3, 7))
    A[2] = A[0] + A[1] + 1e-13 * rng.normal(size=7)          # numerically dependent
    b = np.array([1.0, 2.0, 3.0 + 1e-3])                     # slightly inconsistent with b1 + b2
    x = np.asarray(_blocked(lambda: min_norm_solution(A, b, rtol=1e-8)), float)
    assert np.linalg.norm(x) < 10.0, f"|x| = {np.linalg.norm(x):.3g}: tiny singular values must be truncated, not inverted"
    close(A @ x, b, 1e-3)
    # without truncation the 1e-3 inconsistency is divided by sigma_min ~ 1e-13 and x explodes
    x_raw = np.asarray(_blocked(lambda: min_norm_solution(A, b, rtol=1e-20)), float)
    assert np.linalg.norm(x_raw) > 1e6, f"with rtol = 1e-20 nothing is truncated, |x| should explode, got {np.linalg.norm(x_raw):.3g}: is rtol used?"


def test_closest_solution_and_secondary_objective():
    rng = np.random.default_rng(1205)
    for _ in range(20):
        A, b = rng.normal(size=(3, 7)), rng.normal(size=3)
        x_pref = rng.normal(size=7) * 2
        x = np.asarray(_blocked(lambda: closest_solution(A, b, x_pref)), float)
        x_mn = np.linalg.pinv(A) @ b
        close(A @ x, b, 1e-10)                               # the primary task still holds
        assert np.linalg.norm(x - x_pref) <= np.linalg.norm(x_mn - x_pref) + 1e-12, "the secondary objective must improve"
        close(x, _kkt(A, b, x_pref, np.ones(7)), 1e-9)       # and it is the exact optimum


def test_weighted_secondary_against_kkt():
    rng = np.random.default_rng(1206)
    for _ in range(20):
        A, b = rng.normal(size=(3, 7)), rng.normal(size=3)
        c = rng.uniform(-1, 1, 7)
        w = rng.uniform(0.1, 10, 7)
        x = np.asarray(_blocked(lambda: weighted_secondary(A, b, c, w)), float)
        close(A @ x, b, 1e-9)
        close(x, _kkt(A, b, c, w), 1e-8)
    # a square full-rank A leaves no freedom
    A = rng.normal(size=(4, 4))
    b = rng.normal(size=4)
    close(_blocked(lambda: weighted_secondary(A, b, np.zeros(4), np.ones(4))), np.linalg.solve(A, b), 1e-9)


def test_zero_matrix():
    A = np.zeros((2, 3))
    close(_blocked(lambda: pinv_svd(A)), np.zeros((3, 2)), 0)
    close(_blocked(lambda: null_projector(A)), np.eye(3), 0)
