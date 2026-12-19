import numpy as np


def _blocked_linalg(fn):
    saved = {n: getattr(np.linalg, n) for n in ["det", "inv", "solve", "pinv", "slogdet", "lstsq"]}

    def _blocked(*args, **kwargs):
        raise AssertionError("use cofactors and the adjugate: numpy.linalg routines are blocked here")
    for n in saved:
        setattr(np.linalg, n, _blocked)
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np.linalg, n, f)


def test_reference_values():
    close(det3([[2, 1, 0], [0, 3, 0], [1, 0, 1]]), 6.0, 1e-12)
    close(det3(np.eye(3)), 1.0, 0)
    close(det3([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), 0.0, 1e-12)
    close(adjugate3([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), [[-3, 6, -3], [6, -12, 6], [-3, 6, -3]], 1e-12)


def test_random_against_numpy_with_linalg_blocked():
    rng = np.random.default_rng(601)
    Ms = rng.normal(size=(300, 3, 3)) * rng.uniform(0.1, 10, (300, 1, 1))
    dets = np.linalg.det(Ms)
    invs = np.linalg.inv(Ms)
    got = _blocked_linalg(lambda: [(det3(M), np.asarray(inv3(M), float)) for M in Ms])
    for (d, Ai), dr, ir, M in zip(got, dets, invs, Ms):
        s = np.max(np.abs(M))
        close(d / s ** 3, dr / s ** 3, 1e-12)
        close(Ai @ M, np.eye(3), 1e-8)
        close(Ai / np.max(np.abs(ir)), ir / np.max(np.abs(ir)), 1e-8)


def test_adjugate_identity_also_for_singular():
    rng = np.random.default_rng(602)
    for _ in range(100):
        M = rng.normal(size=(3, 3))
        if rng.random() < 0.5:
            M[2] = 2 * M[0] - M[1]                   # rank 2
        adj = np.asarray(adjugate3(M), float)
        d = det3(M)
        close(M @ adj, d * np.eye(3), 1e-11)          # A adj(A) = det(A) I
        close(adj @ M, d * np.eye(3), 1e-11)


def test_multiplicative_and_transpose_rules():
    rng = np.random.default_rng(603)
    for _ in range(100):
        X, Y = rng.normal(size=(2, 3, 3))
        close(det3(X @ Y), det3(X) * det3(Y), 1e-10)
        close(det3(X.T), det3(X), 1e-12)
        close(det3(2 * X), 8 * det3(X), 1e-11)      # det(cA) = c^n det A
        P = X[[1, 0, 2]]
        close(det3(P), -det3(X), 1e-12)             # a row swap flips the sign


def test_rotation_and_reflection():
    t = 0.7
    R = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1.0]])
    close(det3(R), 1.0, 1e-15)
    close(inv3(R), R.T, 1e-15)                       # orthogonal: inverse = transpose
    F = np.diag([1.0, 1.0, -1.0]) @ R
    close(det3(F), -1.0, 1e-15)


def test_singular_raises_scale_invariantly():
    cases = [np.array([[1.0, 2, 3], [4, 5, 6], [7, 8, 9]]),
             1e-8 * np.array([[1.0, 2, 3], [2, 4, 6], [0, 1, 1]]),
             np.zeros((3, 3)),
             np.array([[1.0, 0, 0], [0, 1, 0], [0, 0, 1e-14]])]
    for M in cases:
        try:
            inv3(M)
        except ValueError:
            continue
        raise AssertionError(f"inv3 must raise ValueError for the (numerically) singular matrix\n{M}")
    # a tiny but well-conditioned matrix is fine: the test must be relative to the scale of A
    small = 1e-6 * np.diag([1.0, 2.0, 3.0])
    close(inv3(small) @ small, np.eye(3), 1e-12)
