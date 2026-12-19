import numpy as np


def _blocked(fn):
    saved = {n: getattr(np.linalg, n) for n in ["eig", "eigh", "eigvals", "eigvalsh", "svd"]}

    def _b(*args, **kwargs):
        raise AssertionError("use the closed form for 2x2: numpy eigen/SVD routines are blocked here")
    for n in saved:
        setattr(np.linalg, n, _b)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def _check_decomp(A, lams, V, tol):
    V = np.asarray(V, float)
    lams = np.asarray(lams, float)
    assert lams[0] <= lams[1], f"eigenvalues must be ascending, got {lams}"
    close(V.T @ V, np.eye(2), tol)
    close(A @ V, V * lams, tol * max(1.0, np.max(np.abs(A))))


def test_plan_example():
    A = np.array([[2.0, 1.0], [1.0, 2.0]])
    lams, V = _blocked(lambda: eig_sym2(A))
    close(lams, [1, 3], 1e-12)
    _check_decomp(A, lams, V, 1e-12)
    v1 = np.asarray(V, float)[:, 0]
    close(abs(v1 @ np.array([1.0, -1.0]) / np.sqrt(2)), 1.0, 1e-12)


def test_random_symmetric_against_eigh():
    rng = np.random.default_rng(1301)
    As = []
    for _ in range(300):
        a, b, d = rng.normal(size=3) * rng.uniform(0.01, 100)
        As.append(np.array([[a, b], [b, d]]))
    refs = [np.linalg.eigvalsh(A) for A in As]
    outs = _blocked(lambda: [eig_sym2(A) for A in As])
    for A, ref, (lams, V) in zip(As, refs, outs):
        close(lams, ref, 1e-12 * max(1.0, np.max(np.abs(A))))
        _check_decomp(A, lams, V, 1e-12)


def test_repeated_and_nearly_repeated():
    lams, V = _blocked(lambda: eig_sym2(3.0 * np.eye(2)))
    close(lams, [3.0, 3.0], 0)
    _check_decomp(3.0 * np.eye(2), lams, V, 1e-15)
    A = np.array([[1.0, 1e-200], [1e-200, 1.0]])        # off-diagonal far below rounding
    lams, V = _blocked(lambda: eig_sym2(A))
    assert np.all(np.isfinite(V)), "tiny off-diagonal entries produced NaN"
    _check_decomp(A, lams, V, 1e-15)
    A = np.array([[1.0 + 1e-15, 1e-9], [1e-9, 1.0]])    # (a - d) and b both tiny: avoid cancellation
    lams, V = _blocked(lambda: eig_sym2(A))
    close(lams[1] - lams[0], np.hypot(A[0, 0] - A[1, 1], 2e-9), 1e-15)   # the naive sqrt(tr^2/4 - det) is off by ~1e-8 here
    _check_decomp(A, lams, V, 1e-12)


def test_diagonal_and_negative():
    lams, V = _blocked(lambda: eig_sym2(np.diag([5.0, -2.0])))
    close(lams, [-2.0, 5.0], 0)
    close(np.abs(np.asarray(V, float)), [[0, 1], [1, 0]], 1e-15)


def test_eigvals2_general():
    cases = [([[4.0, 1.0], [2.0, 3.0]], [2, 5]),
             ([[0.0, -1.0], [1.0, 0.0]], [-1j, 1j]),
             ([[1.0, 1.0], [0.0, 1.0]], [1, 1]),                   # defective: one eigenvector only
             ([[np.cos(0.3), -np.sin(0.3)], [np.sin(0.3), np.cos(0.3)]], [np.exp(-0.3j), np.exp(0.3j)])]
    for A, ref in cases:
        got = np.asarray(_blocked(lambda: eigvals2(A)), complex)
        close(got.real, np.real(ref), 1e-12)
        close(got.imag, np.imag(ref), 1e-12)
    rng = np.random.default_rng(1302)
    for A in rng.normal(size=(100, 2, 2)):
        ref = np.linalg.eigvals(A)
        got = np.asarray(_blocked(lambda: eigvals2(A)), complex)
        g, r = np.sort_complex(got), np.sort_complex(ref)
        close(g.real, r.real, 1e-10)
        close(np.abs(g.imag), np.abs(r.imag), 1e-10)
        close(np.sum(got).real, np.trace(A), 1e-12)                 # sum = trace
        close(np.prod(got).real, np.linalg.det(A), 1e-10)          # product = det


def test_positive_definite_three_ways():
    cases = [
        (np.array([[2.0, -1, 0], [-1, 2, -1], [0, -1, 2]]), True),
        (np.diag([2.0, 0.0, 1.0]), False),                          # semi-definite
        (np.array([[1.0, 1, 0], [1, 1, 0], [0, 0, 1]]), False),     # semi-definite, rank 2
        (np.array([[1.0, 2, 0], [2, 1, 0], [0, 0, 3]]), False),     # positive diagonal, but indefinite
        (np.array([[1.0, 0, 0], [0, 1, 0], [0, 0, -1e-6]]), False),
        (np.array([[4.0, 2], [2, 3]]), True),
        (1e-3 * np.eye(4), True),
    ]
    for A, expected in cases:
        got = tuple(bool(g) for g in is_pos_def(A))
        assert got == (expected,) * 3, f"is_pos_def gave {got}, expected all {expected} for\n{A}"
    rng = np.random.default_rng(1303)
    for _ in range(50):
        B = rng.normal(size=(4, 4))
        A = B @ B.T + 0.1 * np.eye(4)
        assert all(is_pos_def(A)), "B B^T + 0.1 I is positive definite"
        assert not any(is_pos_def(-A)), "-(B B^T + 0.1 I) is not"


def test_non_symmetric_raises():
    try:
        is_pos_def(np.array([[1.0, 2.0], [0.0, 1.0]]))
    except ValueError:
        return
    raise AssertionError("a non-symmetric matrix must raise ValueError")
