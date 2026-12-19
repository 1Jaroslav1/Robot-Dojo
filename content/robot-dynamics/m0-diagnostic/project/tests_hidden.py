import numpy as np
import dis, types


def _loop_ops(fn):
    found, stack = [], [fn.__code__]
    while stack:
        c = stack.pop()
        found += [i.opname for i in dis.get_instructions(c)
                  if i.opname in ("FOR_ITER", "JUMP_BACKWARD", "JUMP_BACKWARD_NO_INTERRUPT")]
        stack += [k for k in c.co_consts if isinstance(k, types.CodeType)]
    return found


class _Forbid:
    """Temporarily replace numpy.linalg shortcuts so the SVD helpers must do the work."""
    NAMES = ("matrix_rank", "pinv", "lstsq", "cond", "inv")

    def __enter__(self):
        self.saved = {n: getattr(np.linalg, n) for n in self.NAMES}
        for n in self.NAMES:
            def stop(*a, _n=n, **k):
                raise AssertionError(f"np.linalg.{_n} is not allowed here: use np.linalg.svd")
            setattr(np.linalg, n, stop)

    def __exit__(self, *exc):
        for n, f in self.saved.items():
            setattr(np.linalg, n, f)
        return False


def _rot(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q * np.sign(np.diag(R))
    return Q if np.linalg.det(Q) > 0 else -Q


def _low_rank(rng, m, n, r):
    return rng.normal(size=(m, r)) @ rng.normal(size=(r, n))


# ---------- pc1: correctness incl. edge cases ----------

def test_pc1_skew_unskew():
    rng = np.random.default_rng(901)
    for _ in range(10):
        a, b = rng.normal(size=3), rng.normal(size=3)
        S = np.asarray(skew(a), float)
        close(S @ b, np.cross(a, b), 1e-12)
        close(S.T, -S, 0)
        close(unskew(S), a, 1e-15)
    W = rng.normal(size=(50, 3))
    SS = np.asarray(skew(W), float)
    assert SS.shape == (50, 3, 3), "skew of an (N, 3) array must be (N, 3, 3)"
    close(np.einsum("nij,nj->ni", SS, W), np.zeros((50, 3)), 1e-12)
    close(unskew(SS), W, 1e-15)
    M = rng.normal(size=(3, 3))
    close(unskew(M), unskew(0.5 * (M - M.T)), 1e-15)


def test_pc1_is_rotation():
    rng = np.random.default_rng(902)
    for _ in range(20):
        assert is_rotation(_rot(rng)), "a random rotation was rejected"
    C = _rot(rng)
    assert not is_rotation(C @ np.diag([1.0, 1.0, -1.0])), "a reflection (det = -1) must be rejected"
    assert not is_rotation(-np.eye(3)), "-I is a reflection in 3D (det = -1)"
    assert not is_rotation(1.001 * C), "a scaled matrix is not a rotation"
    assert not is_rotation(C + 1e-6), "perturbed beyond the tolerance"
    assert is_rotation(C + 1e-12), "within the tolerance"
    assert is_rotation(C + 1e-7, tol=1e-5)
    assert not is_rotation(np.eye(2)), "wrong shape -> False, not an exception"
    bad = C.copy(); bad[0, 0] = np.nan
    assert not is_rotation(bad)


def test_pc1_rank_and_null_space_rank_deficient():
    rng = np.random.default_rng(903)
    for m, n, r in ((5, 4, 2), (3, 6, 1), (6, 6, 5), (4, 7, 4), (8, 3, 3)):
        A = _low_rank(rng, m, n, r)
        with _Forbid():
            rk = rank(A)
            N = np.asarray(null_space(A), float)
        assert rk == r, f"rank of a {m}x{n} rank-{r} matrix: got {rk}"
        assert N.shape == (n, n - r), f"null space shape {N.shape}, expected {(n, n - r)}"
        close(A @ N, np.zeros((m, n - r)), 1e-10)
        close(N.T @ N, np.eye(n - r), 1e-12)


def test_pc1_near_singular_and_tolerance():
    rng = np.random.default_rng(904)
    U, V = _rot(rng), _rot(rng)
    A = U @ np.diag([1.0, 1e-3, 1e-17]) @ V.T
    with _Forbid():
        assert rank(A) == 2, "sigma = 1e-17 is below the default tolerance"
        assert rank(A, tol=1e-2) == 1
        assert rank(A, tol=1e-20) == 3
        N = np.asarray(null_space(A), float)
        N1 = np.asarray(null_space(A, tol=1e-2), float)
        k = condition_number(U @ np.diag([2.0, 1.0, 1e-6]) @ V.T)
    assert N.shape == (3, 1)
    close(abs(N[:, 0] @ V[:, 2]), 1.0, 1e-9)
    assert N1.shape == (3, 2)
    close(k, 2e6, 1e-3)


def test_pc1_extreme_shapes():
    with _Forbid():
        Z = np.asarray(null_space(np.zeros((2, 4))), float)
        F = np.asarray(null_space(np.eye(3)), float)
        assert rank(np.zeros((3, 3))) == 0
        assert condition_number(np.diag([1.0, 0.0])) == np.inf
        close(condition_number(np.eye(4)), 1.0, 1e-12)
        close(condition_number(np.array([[3.0, 0.0], [0.0, 1.0], [0.0, 0.0]])), 3.0, 1e-12)
    assert Z.shape == (4, 4)
    close(Z.T @ Z, np.eye(4), 1e-12)
    assert F.shape == (3, 0), "a full-rank square matrix has an empty null space (3, 0)"


def test_pc1_lstsq_fit():
    rng = np.random.default_rng(905)
    # line fit y = 2 x - 1 + noise
    x = np.linspace(0, 1, 40)
    y = 2 * x - 1 + 0.01 * rng.normal(size=40)
    A = np.column_stack([x, np.ones_like(x)])
    ref = np.linalg.solve(A.T @ A, A.T @ y)
    with _Forbid():
        th = np.asarray(lstsq_fit(A, y), float)
    close(th, ref, 1e-10)
    # rank-deficient: minimum-norm solution
    B = _low_rank(rng, 6, 4, 2)
    b = rng.normal(size=6)
    ref = np.linalg.pinv(B) @ b
    with _Forbid():
        xs = np.asarray(lstsq_fit(B, b), float)
    close(xs, ref, 1e-9)
    close(xs @ np.asarray(null_space(B), float), np.zeros(2), 1e-9)


# ---------- pc2: RK4 order ----------

def test_pc2_rk4_error_ratio_when_halving_dt():
    global __viz__
    f = lambda t, x: -x
    errs = []
    for n in (10, 20, 40, 80):
        t = np.linspace(0, 1, n + 1)
        xs = np.asarray(integrate(f, np.array([1.0]), t, "rk4"), float)
        assert xs.shape == (n + 1, 1)
        errs.append(abs(xs[-1, 0] - np.exp(-1.0)))
    ratios = [errs[i] / errs[i + 1] for i in range(3)]
    __viz__ = {"t": [10, 20, 40, 80], "log10 RK4 error": np.log10(errs).tolist()}
    for r in ratios:
        assert 14 < r < 18, f"rk4_error_ratio_when_halving_dt = {r:.2f}, expected 16 +- 2"


def test_pc2_euler_and_nonuniform_grid():
    f = lambda t, x: -x
    e = [abs(np.asarray(integrate(f, [1.0], np.linspace(0, 1, n + 1), "euler"), float)[-1, 0] - np.exp(-1)) for n in (200, 400)]
    close(e[0] / e[1], 2.0, 0.05)
    t = np.sort(np.concatenate([[0.0, 2.0], np.random.default_rng(906).uniform(0, 2, 300)]))
    g = lambda t, x: np.array([x[1], -x[0]])
    xs = np.asarray(integrate(g, np.array([0.0, 1.0]), t, "rk4"), float)
    close(xs[:, 0], np.sin(t), 1e-6)


def test_pc2_unknown_method():
    try:
        integrate(lambda t, x: x, [1.0], [0.0, 1.0], "midpoint-ish")
    except ValueError:
        return
    raise AssertionError("an unknown method must raise ValueError")


# ---------- pc3: no Python loops ----------

def test_pc3_no_loops_in_linear_algebra_helpers():
    for fn in (skew, unskew, is_rotation, rank, null_space, condition_number):
        ops = _loop_ops(fn)
        assert not ops, f"{fn.__name__} contains a Python loop ({ops[0]}); use array operations"
