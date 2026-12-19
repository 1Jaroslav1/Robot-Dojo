import numpy as np


def _image(m=64, n=48):
    """A synthetic grayscale image: smooth shading, a bright disc and a bar, plus fixed-seed noise."""
    y, x = np.mgrid[0:m, 0:n] / np.array([m, n])[:, None, None]
    img = 0.4 * x + 0.3 * y ** 2
    img += 0.8 * (((x - 0.6) ** 2 + (y - 0.4) ** 2) < 0.04)
    img += 0.5 * ((np.abs(y - 0.75) < 0.05) & (x < 0.7))
    img += 0.02 * np.random.default_rng(1601).normal(size=(m, n))
    return img


def test_low_rank_basics():
    A = _image()
    close(low_rank(A, 0), np.zeros_like(A), 0)
    close(low_rank(A, 48), A, 1e-12)
    Ak = np.asarray(low_rank(A, 5), float)
    assert np.linalg.matrix_rank(Ak) == 5


def test_eckart_young_on_image():
    A = _image()
    s = np.linalg.svd(A, compute_uv=False)
    ks, rel2, relF = (np.asarray(v, float) for v in error_curve(A))
    close(ks, np.arange(49), 0)
    ey2 = np.append(s, 0.0) / s[0]                            # ||A - A_k||_2 = sigma_{k+1}
    eyF = np.sqrt(np.append(np.cumsum((s ** 2)[::-1])[::-1], 0.0)) / np.linalg.norm(A)
    close(rel2, ey2, 1e-10)
    close(relF, eyF, 1e-10)
    assert np.all(np.diff(rel2) <= 1e-12) and rel2[-1] < 1e-12
    global __viz__
    __viz__ = {"k": ks.tolist(), "rel_err_2": rel2.tolist(), "rel_err_F": relF.tolist()}


def test_svd_truncation_beats_other_rank_k_matrices():
    A = _image()
    rng = np.random.default_rng(1602)
    for k in [1, 3, 8]:
        best = np.linalg.norm(A - np.asarray(low_rank(A, k), float), 2)
        for _ in range(5):
            # projection onto k random directions, and onto k columns of A: both rank k, both worse
            Q = np.linalg.qr(rng.normal(size=(A.shape[0], k)))[0]
            assert np.linalg.norm(A - Q @ (Q.T @ A), 2) >= best - 1e-12
            C = A[:, rng.choice(A.shape[1], k, replace=False)]
            Qc = np.linalg.qr(C)[0]
            assert np.linalg.norm(A - Qc @ (Qc.T @ A), 2) >= best - 1e-12


def test_smallest_rank_from_singular_values():
    A = _image()
    s = np.linalg.svd(A, compute_uv=False)
    for target in [0.5, 0.1, 0.05, 0.02, 1e-3]:
        k = smallest_rank(A, target)
        assert np.linalg.norm(A - low_rank(A, k), 2) / s[0] <= target + 1e-12
        if k > 0:
            assert np.linalg.norm(A - low_rank(A, k - 1), 2) / s[0] > target, f"k = {k} is not the smallest for {target}"
    assert smallest_rank(A, 1.0) == 0
    assert smallest_rank(np.diag([4.0, 2.0, 1.0]), 0.5) == 1     # sigma_2 / sigma_1 = 0.5
    assert smallest_rank(np.diag([4.0, 2.0, 1.0]), 0.3) == 2


def test_storage_ratio():
    close(storage_ratio(64, 48, 10), 10 * 113 / (64 * 48), 1e-15)
    close(storage_ratio(512, 512, 0), 0.0, 0)


def test_condition_number():
    close(condition_number(np.diag([10.0, 0.1])), 100.0, 1e-10)
    close(condition_number(np.diag([-3.0, 1.0])), 3.0, 1e-12)
    kr = condition_number(np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0]]))   # rank 1: sigma_2 is 0 up to rounding
    assert kr > 1e15, f"a rank-deficient matrix must have a huge (or infinite) condition number, got {kr}"
    assert condition_number(np.zeros((2, 2))) == np.inf, "sigma_min = 0 must give np.inf (not nan)"
    rng = np.random.default_rng(1603)
    for _ in range(20):
        A = rng.normal(size=(5, 3))
        close(condition_number(A) / np.linalg.cond(A), 1.0, 1e-10)


def test_randomized_low_rank():
    A = _image()
    s = np.linalg.svd(A, compute_uv=False)
    saved = np.linalg.svd

    def _svd_small_only(M, *args, **kwargs):
        M = np.asarray(M)
        if min(M.shape) > 20:
            raise AssertionError(f"np.linalg.svd called on a {M.shape} matrix: only the small (k + p) x n matrix B may be decomposed")
        return saved(M, *args, **kwargs)
    np.linalg.svd = _svd_small_only
    try:
        outs = {k: np.asarray(randomized_low_rank(A, k, p=5, q=2, seed=3), float) for k in [2, 5, 10]}
        again = np.asarray(randomized_low_rank(A, 5, p=5, q=2, seed=3), float)
    finally:
        np.linalg.svd = saved
    close(again, outs[5], 1e-12)                              # the seed makes it reproducible
    for k, Ak in outs.items():
        assert Ak.shape == A.shape
        assert np.linalg.matrix_rank(Ak, tol=1e-9 * s[0]) <= k
        err = np.linalg.norm(A - Ak, 2)
        assert err <= 1.5 * s[k], f"k = {k}: randomized error {err:.4g} vs optimal sigma_(k+1) = {s[k]:.4g}"
        assert err >= s[k] - 1e-10, "no rank-k matrix can beat sigma_(k+1)"
