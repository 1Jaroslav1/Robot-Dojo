import numpy as np

_names = ["matrix_rank", "svd", "qr", "lstsq", "pinv", "eig", "eigh"]


def _blocked_linalg(fn):
    saved = {n: getattr(np.linalg, n) for n in _names}

    def _blocked(*args, **kwargs):
        raise AssertionError("find rank and null space by elimination: numpy.linalg rank/factorisations are blocked here")
    for n in saved:
        setattr(np.linalg, n, _blocked)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def test_plan_and_diagnostic_matrices():
    A = np.array([[1.0, 2, 3], [2, 4, 6], [1, 0, 1]])
    R, piv = rref(A)
    close(R, [[1, 0, 1], [0, 1, 1], [0, 0, 0]], 1e-12)
    assert list(piv) == [0, 1]
    close(null_space_basis(A), [[-1], [-1], [1]], 1e-12)
    close(column_space_basis(A), A[:, :2], 0)
    B = np.array([[1.0, 2, 3], [2, 4, 6]])
    assert rank(B) == 1
    N = np.asarray(null_space_basis(B), float)
    close(N, [[-2, -3], [1, 0], [0, 1]], 1e-12)          # special solutions for free x2, x3


def test_random_low_rank_with_linalg_blocked():
    rng = np.random.default_rng(901)
    cases = []
    for m, n, r in [(3, 5, 2), (5, 3, 3), (6, 6, 4), (4, 7, 1), (7, 4, 2), (5, 5, 5)]:
        A = (rng.integers(-4, 5, (m, r)) @ rng.integers(-4, 5, (r, n))).astype(float)
        cases.append((A, np.linalg.matrix_rank(A)))
    outs = _blocked_linalg(lambda: [(rank(A), np.asarray(null_space_basis(A), float), np.asarray(column_space_basis(A), float)) for A, _ in cases])
    for (A, r_ref), (r, N, C) in zip(cases, outs):
        m, n = A.shape
        assert r == r_ref, f"rank {r}, expected {r_ref} for\n{A}"
        assert N.shape == (n, n - r), f"null-space basis shape {N.shape}, expected {(n, n - r)} (rank-nullity)"
        close(A @ N, np.zeros((m, n - r)), 1e-9)
        if n - r:
            assert np.linalg.matrix_rank(N) == n - r, "null-space basis columns are not independent"
        assert C.shape == (m, r) and np.linalg.matrix_rank(C) == r
        # every column of A lies in span(C)
        coef = np.linalg.lstsq(C, A, rcond=None)[0] if r else np.zeros((0, n))
        close(C @ coef, A, 1e-9)


def test_special_solution_structure():
    rng = np.random.default_rng(902)
    A = (rng.integers(-3, 4, (3, 2)) @ rng.integers(-3, 4, (2, 6))).astype(float)
    R, piv = rref(A)
    free = [j for j in range(6) if j not in piv]
    N = np.asarray(null_space_basis(A), float)
    close(N[free, :], np.eye(len(free)), 1e-12)          # identity on the free variables
    R = np.asarray(R, float)
    close(R[:len(piv)][:, piv], np.eye(len(piv)), 1e-12)  # pivot columns are unit columns


def test_edge_cases():
    assert rank(np.zeros((3, 4))) == 0
    close(null_space_basis(np.zeros((2, 3))), np.eye(3), 0)
    N = np.asarray(null_space_basis(np.eye(4)), float)
    assert N.shape == (4, 0)
    assert rank([[0.0, 0.0, 5.0]]) == 1                   # the pivot is not in the first column
    close(null_space_basis([[0.0, 0.0, 5.0]]), [[1, 0], [0, 1], [0, 0]], 1e-15)


def test_tolerance_controls_numerical_rank():
    rng = np.random.default_rng(903)
    A = rng.normal(size=(5, 3)) @ rng.normal(size=(3, 6))
    noisy = A + 1e-11 * rng.normal(size=A.shape)
    assert rank(noisy) == 5, "with the default tolerance, noise of 1e-11 makes the matrix full rank"
    assert rank(noisy, tol=1e-8) == 3, "with tol = 1e-8 the numerical rank is 3"
    N = np.asarray(null_space_basis(noisy, tol=1e-8), float)
    assert N.shape == (6, 3)
    close(noisy @ N / np.max(np.abs(N)), np.zeros((5, 3)), 1e-7)


def test_scale_invariance():
    A = np.array([[1.0, 2, 3], [2, 4, 6], [1, 0, 1]])
    for s in [1e-12, 1e12]:
        assert rank(s * A) == 2, f"rank must not depend on the scale (s = {s:g})"
