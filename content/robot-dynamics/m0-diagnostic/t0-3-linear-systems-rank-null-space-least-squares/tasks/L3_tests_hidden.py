import numpy as np

_names = ["qr", "lstsq", "svd", "pinv", "solve", "inv", "eig", "eigh", "cholesky"]


def _blocked_linalg(fn):
    saved = {n: getattr(np.linalg, n) for n in _names}

    def _blocked(*args, **kwargs):
        raise AssertionError("write Householder QR and back substitution yourself: numpy.linalg solvers are blocked here")
    for n in saved:
        setattr(np.linalg, n, _blocked)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def test_vander():
    close(vander([2.0, 3.0], 3), [[1, 2, 4, 8], [1, 3, 9, 27]], 0)


def test_householder_qr_random():
    rng = np.random.default_rng(1101)
    As = [rng.normal(size=s) for s in [(3, 3), (10, 4), (50, 11), (7, 1)]]
    As.append(np.array([[0.0, 1.0], [0.0, 2.0], [3.0, 0.0]]))   # zero leading entry
    outs = _blocked_linalg(lambda: [householder_qr(A) for A in As])
    for A, (Q, R) in zip(As, outs):
        Q, R = np.asarray(Q, float), np.asarray(R, float)
        assert Q.shape == A.shape and R.shape == (A.shape[1],) * 2, f"shapes {Q.shape}, {R.shape} for A {A.shape}"
        close(Q @ R, A, 1e-12)
        close(Q.T @ Q, np.eye(A.shape[1]), 1e-12)
        close(np.tril(R, -1), np.zeros_like(R), 1e-14)


def test_householder_keeps_orthogonality_when_ill_conditioned():
    A = vander(np.linspace(0, 1, 50), 10)
    Q, R = _blocked_linalg(lambda: householder_qr(A))
    Q = np.asarray(Q, float)
    assert np.linalg.norm(Q.T @ Q - np.eye(11)) < 1e-13, "Householder Q must stay orthonormal to rounding even for kappa ~ 2e7"


def test_back_substitution_random():
    rng = np.random.default_rng(1102)
    for n in [1, 3, 8]:
        R = np.triu(rng.normal(size=(n, n))) + 3 * np.eye(n)
        x = rng.normal(size=n)
        close(_blocked_linalg(lambda: back_substitution(R, R @ x)), x, 1e-12)


def test_solve_qr_least_squares():
    rng = np.random.default_rng(1103)
    A = rng.normal(size=(30, 5))
    b = rng.normal(size=30)
    ref = np.linalg.lstsq(A, b, rcond=None)[0]
    got = _blocked_linalg(lambda: solve_qr(A, b))
    close(got, ref, 1e-12)
    close(A.T @ (b - A @ np.asarray(got)), np.zeros(5), 1e-12)


def test_normal_equations_lose_twice_the_digits():
    s = study()
    A = vander(np.linspace(0, 1, 50), 10)
    close(s["kappa_A"] / np.linalg.cond(A), 1.0, 1e-6)
    r = s["kappa_AtA"] / s["kappa_A"] ** 2
    assert 0.1 < r < 10, f"kappa(A^T A) should be about kappa(A)^2, ratio {r:.3g}"
    eps = np.finfo(float).eps
    close(s["digits_qr"], np.log10(s["err_qr"] / eps), 1e-9)
    close(s["digits_normal"], np.log10(s["err_normal"] / eps), 1e-9)
    assert s["err_qr"] < 1e-7, f"QR error {s['err_qr']:.2g} too large: kappa(A) ~ 2e7 allows about 1e-9"
    assert s["err_normal"] > 1e3 * s["err_qr"], f"normal equations ({s['err_normal']:.2g}) should be far worse than QR ({s['err_qr']:.2g})"
    q = s["digits_normal"] / s["digits_qr"]
    assert 1.5 < q < 4, f"digits lost: normal {s['digits_normal']:.1f}, QR {s['digits_qr']:.1f} (ratio {q:.2f}, expected about 2)"


def test_study_on_a_better_conditioned_problem():
    s = study(n_points=30, deg=4)
    assert s["kappa_A"] < 1e4
    assert s["err_normal"] < 1e-6 and s["err_qr"] < 1e-11
