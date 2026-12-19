import numpy as np


def _block_qr(fn):
    saved = {n: getattr(np.linalg, n) for n in ["qr", "svd", "lstsq", "pinv", "eig", "eigh", "cholesky"]}

    def _blocked(*args, **kwargs):
        raise AssertionError("implement Gram-Schmidt yourself: numpy.linalg factorisations are blocked here")
    for n in saved:
        setattr(np.linalg, n, _blocked)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def _cond_matrix(rng, m, n, kappa):
    U = np.linalg.qr(rng.normal(size=(m, n)))[0]
    V = np.linalg.qr(rng.normal(size=(n, n)))[0]
    return U @ np.diag(np.logspace(0, -np.log10(kappa), n)) @ V.T


def test_well_conditioned_factorisation():
    rng = np.random.default_rng(801)
    As = [rng.normal(size=(m, n)) for m, n in [(3, 3), (5, 2), (20, 7), (8, 8), (6, 1)]]
    for name in ["cgs_qr", "mgs_qr"]:
        f = globals()[name]
        outs = _block_qr(lambda: [f(A) for A in As])
        for A, (Q, R) in zip(As, outs):
            Q, R = np.asarray(Q, float), np.asarray(R, float)
            assert Q.shape == A.shape and R.shape == (A.shape[1], A.shape[1]), f"{name}: wrong shapes {Q.shape}, {R.shape}"
            close(Q @ R, A, 1e-12)
            close(np.tril(R, -1), np.zeros_like(R), 0)
            assert np.all(np.diag(R) > 0), f"{name}: the diagonal of R must be positive"
            close(Q.T @ Q, np.eye(A.shape[1]), 1e-12)


def test_matches_unique_qr():
    # with diag(R) > 0 the thin QR is unique, so both must agree with numpy up to rounding
    rng = np.random.default_rng(802)
    A = rng.normal(size=(9, 5))
    Qn, Rn = np.linalg.qr(A)
    S = np.diag(np.sign(np.diag(Rn)))
    Qn, Rn = Qn @ S, S @ Rn
    for f in (cgs_qr, mgs_qr):
        Q, R = f(A)
        close(Q, Qn, 1e-12)
        close(R, Rn, 1e-12)


def test_dependent_column_raises():
    rng = np.random.default_rng(803)
    A = rng.normal(size=(6, 3))
    A = np.column_stack([A, A[:, 0] - 2 * A[:, 2]])
    for f in (cgs_qr, mgs_qr):
        try:
            f(A)
        except ValueError:
            continue
        raise AssertionError(f"{f.__name__} must raise ValueError for a dependent column")


def test_orthogonality_loss():
    close(orthogonality_loss(np.eye(4)[:, :3]), 0.0, 0)
    Q = np.array([[1.0, 1.0], [0.0, 1.0]]) / np.array([1.0, np.sqrt(2.0)])
    close(orthogonality_loss(Q), np.sqrt(2) * np.sqrt(0.5), 1e-12)


def test_cgs_loses_orthogonality_mgs_much_less():
    rng = np.random.default_rng(804)
    for kappa in [1e8, 1e10]:
        A = _cond_matrix(rng, 40, 10, kappa)
        lc = orthogonality_loss(cgs_qr(A)[0])
        lm = orthogonality_loss(mgs_qr(A)[0])
        eps = np.finfo(float).eps
        assert lm <= 1e3 * kappa * eps, f"kappa {kappa:g}: MGS loss {lm:.2g} should stay near kappa * eps"
        assert lc >= 1e2 * lm, f"kappa {kappa:g}: CGS loss {lc:.2g} should be far worse than MGS loss {lm:.2g}"
        # both still reproduce A: the problem is Q, not the product
        for f in (cgs_qr, mgs_qr):
            Q, R = f(A)
            close(np.asarray(Q, float) @ np.asarray(R, float), A, 1e-12)


def test_loss_study_reproducible():
    rows = loss_study([1e2, 1e6, 1e10], m=30, n=8, seed=5)
    assert len(rows) == 3
    rng = np.random.default_rng(5)
    for (k, lc, lm), kappa in zip(rows, [1e2, 1e6, 1e10]):
        A = _cond_matrix(rng, 30, 8, kappa)
        close(k, kappa, 0)
        close(lc, orthogonality_loss(cgs_qr(A)[0]), 1e-12 + 1e-9 * lc)
        close(lm, orthogonality_loss(mgs_qr(A)[0]), 1e-12 + 1e-9 * lm)
    assert rows[-1][1] > 1e3 * rows[0][1], "CGS loss must grow strongly with kappa"
