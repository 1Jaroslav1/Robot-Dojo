import numpy as np


def _blocked_linalg(fn):
    saved = {n: getattr(np.linalg, n) for n in ["det", "inv", "solve", "pinv", "slogdet", "lstsq"]}

    def _blocked(*args, **kwargs):
        raise AssertionError("eliminate yourself: numpy.linalg inv/det/solve are blocked here")
    for n in saved:
        setattr(np.linalg, n, _blocked)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def test_random_matrices_blocked_linalg():
    rng = np.random.default_rng(701)
    Ms = [rng.normal(size=(n, n)) for n in [1, 2, 3, 5, 8, 12] for _ in range(5)]
    dets = [np.linalg.det(M) for M in Ms]
    got = _blocked_linalg(lambda: [gauss_jordan(M) for M in Ms])
    for (d, X), dr, M in zip(got, dets, Ms):
        assert X is not None, "a random matrix was reported singular"
        close(d, dr, 1e-10 * max(1.0, abs(dr)))
        close(np.asarray(X, float) @ M, np.eye(len(M)), 1e-9)


def test_pivoting_is_needed():
    # no pivoting divides by 1e-20 and returns garbage; partial pivoting is exact to rounding
    A = np.array([[1e-20, 1.0], [1.0, 1.0]])
    d, X = gauss_jordan(A)
    close(d, 1e-20 - 1.0, 1e-15)
    close(X, [[-1.0, 1.0], [1.0, 0.0]], 1e-12)
    B = np.array([[0.0, 2.0, 1.0], [0.0, 0.0, 3.0], [4.0, 1.0, 0.0]])
    d, X = gauss_jordan(B)
    close(d, 24.0, 1e-12)
    close(np.asarray(X, float) @ B, np.eye(3), 1e-14)


def test_determinant_sign_from_swaps():
    P = np.eye(4)[[3, 0, 1, 2]]                    # a 4-cycle: odd permutation
    d, X = gauss_jordan(P)
    close(d, -1.0, 1e-15)
    close(X, P.T, 1e-15)
    d, _ = gauss_jordan(np.eye(5)[[1, 0, 3, 2, 4]])  # two swaps: even
    close(d, 1.0, 1e-15)


def test_singular_detection():
    for M in [np.array([[1.0, 2.0], [2.0, 4.0]]), np.array([[1.0, 2, 3], [4, 5, 6], [7, 8, 9]]),
              np.zeros((3, 3)), 1e-30 * np.array([[1.0, 2, 3], [4, 5, 6], [7, 8, 9]])]:
        d, X = gauss_jordan(M)
        assert X is None and d == 0.0, f"expected (0.0, None) for the singular matrix\n{M}\n got det {d}"
    # well-conditioned but tiny: not singular
    d, X = gauss_jordan(1e-30 * np.eye(3))
    assert X is not None
    close(d / 1e-90, 1.0, 1e-12)


def test_hilbert_helpers():
    close(hilbert(3), [[1, 1 / 2, 1 / 3], [1 / 2, 1 / 3, 1 / 4], [1 / 3, 1 / 4, 1 / 5]], 1e-15)
    for n in [1, 2, 5, 8]:
        E = np.asarray(hilbert_inverse_exact(n), float)
        close(E, E.T, 0)
        close(hilbert(n) @ E, np.eye(n), 1e-6)
        assert np.all(E == np.round(E)), "the exact inverse of a Hilbert matrix has integer entries"
    close(hilbert_inverse_exact(4)[3, 3], 2800.0, 0)


def test_hilbert_study_shows_condition_number():
    ns = [4, 6, 8, 10, 12]
    rows = hilbert_study(ns)
    assert [r[0] for r in rows] == ns
    eps = np.finfo(float).eps
    errs = []
    for n, kappa, err in rows:
        close(kappa / np.linalg.cond(hilbert(n)), 1.0, 1e-6)
        _, X = gauss_jordan(hilbert(n))
        E = hilbert_inverse_exact(n)
        ref = np.linalg.norm(np.asarray(X, float) - E) / np.linalg.norm(E)
        close(err / ref, 1.0, 1e-6)
        assert err <= 1e3 * kappa * eps, f"n = {n}: error {err:.2g} is far above kappa * eps = {kappa * eps:.2g}"
        errs.append(err)
    assert errs[-1] > 1e-4 and errs[0] < 1e-11, f"expected tiny error at n = 4 and a large one at n = 12, got {errs}"
    assert all(b > a for a, b in zip(errs, errs[1:])), f"the error should grow with n (with kappa), got {errs}"
