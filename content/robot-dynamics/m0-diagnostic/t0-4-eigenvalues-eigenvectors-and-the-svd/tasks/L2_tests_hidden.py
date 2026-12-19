import numpy as np


def _blocked(fn):
    saved = {n: getattr(np.linalg, n) for n in ["eig", "eigh", "eigvals", "eigvalsh", "svd"]}

    def _b(*args, **kwargs):
        raise AssertionError("iterate yourself: numpy eigen/SVD routines are blocked here")
    for n in saved:
        setattr(np.linalg, n, _b)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def _sym_with(eigs, seed):
    rng = np.random.default_rng(seed)
    Q = np.linalg.qr(rng.normal(size=(len(eigs), len(eigs))))[0]
    return Q @ np.diag(eigs) @ Q.T, Q


def test_random_spd_against_eigh():
    rng = np.random.default_rng(1401)
    for s in range(10):
        B = rng.normal(size=(6, 6))
        A = B @ B.T
        w, W = np.linalg.eigh(A)
        lam, v, it = _blocked(lambda: power_iteration(A, tol=1e-10, seed=s))
        v = np.asarray(v, float)
        close(lam, w[-1], 1e-8 * w[-1])
        close(np.linalg.norm(v), 1.0, 1e-12)
        close(abs(v @ W[:, -1]), 1.0, 1e-8)
        close(np.linalg.norm(A @ v - lam * v), 0.0, 1e-9 * max(1, abs(lam)))
        assert 1 <= it < 10000


def test_negative_dominant_eigenvalue():
    A, Q = _sym_with([-5.0, 1.0, 2.0, 0.5], 1402)
    lam, v, _ = _blocked(lambda: power_iteration(A))
    close(lam, -5.0, 1e-9)                       # the sign comes from the Rayleigh quotient
    close(abs(np.asarray(v) @ Q[:, 0]), 1.0, 1e-9)


def test_slow_gap_still_converges():
    A, Q = _sym_with([10.0, 9.9, 1.0, -3.0, 0.2], 1403)     # ratio 0.99
    lam, v, it = _blocked(lambda: power_iteration(A, tol=1e-10, max_iter=20000))
    close(lam, 10.0, 1e-8)
    assert it > 100, "a gap of 1 % cannot converge in a handful of steps: check the stopping rule"


def test_equal_magnitude_pair_raises():
    A, _ = _sym_with([3.0, -3.0, 1.0], 1404)             # +3 and -3: v keeps flipping between them
    try:
        _blocked(lambda: power_iteration(A, max_iter=500))
    except RuntimeError:
        return
    raise AssertionError("with lambda = +3 and -3 the iteration cannot converge: raise RuntimeError after max_iter")


def test_reproducible_seed():
    A, _ = _sym_with([4.0, 2.0, 1.0], 1405)
    r1 = power_iteration(A, seed=7)
    r2 = power_iteration(A, seed=7)
    assert r1[2] == r2[2], "the same seed must give the same number of iterations"
    close(r1[1], r2[1], 0)


def test_top_k_by_deflation():
    eigs = [9.0, -6.0, 4.0, 2.0, 1.0, 0.5]
    A, Q = _sym_with(eigs, 1406)
    lams, V = _blocked(lambda: top_k_eigs(A, 3))
    V = np.asarray(V, float)
    close(lams, [9.0, -6.0, 4.0], 1e-7)
    assert V.shape == (6, 3)
    close(np.abs(V.T @ Q[:, :3]), np.eye(3), 1e-6)
    close(V.T @ V, np.eye(3), 1e-6)


def test_sigma_max_of_jacobians():
    # 2R arm, l1 = l2 = 1: J = [[-s1 - s12, -s12], [c1 + c12, c12]]
    def J2R(q1, q2):
        s1, c1, s12, c12 = np.sin(q1), np.cos(q1), np.sin(q1 + q2), np.cos(q1 + q2)
        return np.array([[-s1 - s12, -s12], [c1 + c12, c12]])
    rng = np.random.default_rng(1407)
    Js = [J2R(*rng.uniform(-np.pi, np.pi, 2)) for _ in range(20)] + [J2R(0.3, 0.0), rng.normal(size=(3, 6)), rng.normal(size=(6, 3))]
    refs = [np.linalg.svd(J, compute_uv=False)[0] for J in Js]
    outs = _blocked(lambda: [sigma_max(J) for J in Js])
    for J, r, s in zip(Js, refs, outs):
        close(s, r, 1e-8 * max(1.0, r))
    # stretched arm (q2 = 0): J = (-s1, c1) [2, 1], rank 1, so sigma_max = |(2, 1)| = sqrt(5)
    close(_blocked(lambda: sigma_max(J2R(0.3, 0.0))), np.sqrt(5.0), 1e-8)
