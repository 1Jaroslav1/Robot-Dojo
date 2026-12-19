import numpy as np


def _no_svd(fn):
    saved = np.linalg.svd

    def _b(*args, **kwargs):
        raise AssertionError("build the SVD from eigh(A^T A): np.linalg.svd is blocked here")
    np.linalg.svd = _b
    try:
        return fn()
    finally:
        np.linalg.svd = saved


def _check(A, out, tol):
    U, s, Vt = (np.asarray(x, float) for x in out)
    m, n = A.shape
    p = min(m, n)
    assert U.shape == (m, p) and s.shape == (p,) and Vt.shape == (p, n), f"shapes {U.shape}, {s.shape}, {Vt.shape} for A {A.shape}"
    assert np.all(s >= 0) and np.all(np.diff(s) <= 1e-15), f"singular values must be non-negative and descending, got {s}"
    close(U.T @ U, np.eye(p), tol)
    close(Vt @ Vt.T, np.eye(p), tol)
    close(U @ np.diag(s) @ Vt, A, tol * max(1.0, s[0] if s.size else 1.0))
    close(s, np.linalg.svd(A, compute_uv=False), tol * max(1.0, s[0]))


def test_plan_shape_2x3_random():
    rng = np.random.default_rng(1501)
    As = [rng.normal(size=(2, 3)) for _ in range(50)]
    outs = _no_svd(lambda: [svd_via_eig(A) for A in As])
    for A, o in zip(As, outs):
        _check(A, o, 1e-10)


def test_other_shapes():
    rng = np.random.default_rng(1502)
    As = [rng.normal(size=s) for s in [(3, 2), (4, 4), (1, 5), (5, 1), (6, 3)]]
    outs = _no_svd(lambda: [svd_via_eig(A) for A in As])
    for A, o in zip(As, outs):
        _check(A, o, 1e-9)


def test_signs_must_match():
    # eigh returns each v_i only up to sign: U must be built from A v_i, not from a separate eigh(A A^T)
    A = np.array([[3.0, 2.0, 2.0], [2.0, 3.0, -2.0]])
    for flip in [1.0, -1.0]:
        U, s, Vt = _no_svd(lambda: svd_via_eig(flip * A))
        close(np.asarray(U) @ np.diag(s) @ np.asarray(Vt), flip * A, 1e-12)


def test_diagnostic_and_rank_deficient():
    U, s, Vt = _no_svd(lambda: svd_via_eig(np.diag([-3.0, 1.0])))
    close(s, [3.0, 1.0], 1e-12)                       # singular values are never negative
    close(np.asarray(U) @ np.diag(s) @ np.asarray(Vt), np.diag([-3.0, 1.0]), 1e-12)
    A = np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0]])  # rank 1
    out = _no_svd(lambda: svd_via_eig(A))
    _check(A, out, 1e-10)
    close(out[1], [np.sqrt(70.0), 0.0], 1e-7)
    Z = np.zeros((2, 3))
    out = _no_svd(lambda: svd_via_eig(Z))
    U, s, Vt = (np.asarray(x, float) for x in out)
    close(s, [0.0, 0.0], 0)
    close(U.T @ U, np.eye(2), 1e-12)
    close(Vt @ Vt.T, np.eye(2), 1e-12)


def test_rank_one_square_completion():
    rng = np.random.default_rng(1503)
    u, v = rng.normal(size=4), rng.normal(size=4)
    A = np.outer(u, v)
    out = _no_svd(lambda: svd_via_eig(A))
    _check(A, out, 1e-9)


def test_eig_route_loses_small_singular_values():
    rng = np.random.default_rng(1504)
    U = np.linalg.qr(rng.normal(size=(2, 2)))[0]
    V = np.linalg.qr(rng.normal(size=(3, 3)))[0][:, :2]
    A = U @ np.diag([1.0, 1e-10]) @ V.T
    via_eig, via_svd = smallest_sigma_two_ways(A)
    close(via_svd / 1e-10, 1.0, 1e-5)                 # LAPACK SVD keeps it
    assert abs(via_eig - 1e-10) / 1e-10 > 0.1, \
        f"via eig(A^T A) the value 1e-10 squared to 1e-20 is below rounding of 1.0 (~1e-16): expected a large error, got {via_eig:.3g}"
    close(via_eig, np.asarray(svd_via_eig(A)[1], float)[-1], 0)
