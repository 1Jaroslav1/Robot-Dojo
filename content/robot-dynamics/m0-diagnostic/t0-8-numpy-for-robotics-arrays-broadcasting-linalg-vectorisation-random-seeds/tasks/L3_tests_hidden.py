import numpy as np
import dis, types


def _loop_ops(fn):
    found, stack = [], [fn.__code__]
    while stack:
        c = stack.pop()
        found += [i.opname for i in dis.get_instructions(c) if i.opname in ("FOR_ITER", "JUMP_BACKWARD", "JUMP_BACKWARD_NO_INTERRUPT")]
        stack += [k for k in c.co_consts if isinstance(k, types.CodeType)]
    return found


def _Rz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def test_ten_thousand_rotations():
    C = np.asarray(random_rotations(10000, np.random.default_rng(831)))
    assert C.shape == (10000, 3, 3), f"expected (10000, 3, 3), got {C.shape}"
    close(np.linalg.det(C), np.ones(10000), 1e-10)
    close(np.einsum("nki,nkj->nij", C, C), np.broadcast_to(np.eye(3), C.shape), 1e-10)
    assert np.std(C[:, 0, 0]) > 0.3, "the matrices should be spread over all rotations"


def test_reproducible_seed():
    A = random_rotations(5, np.random.default_rng(832))
    B = random_rotations(5, np.random.default_rng(832))
    D = random_rotations(5, np.random.default_rng(833))
    close(A, B, 0)
    assert not np.allclose(A, D), "different seeds should give different matrices"


def test_apply_batch_against_loop():
    rng = np.random.default_rng(834)
    C = np.asarray(random_rotations(10000, rng))
    v = rng.normal(size=(10000, 3))
    out = np.asarray(apply_batch(C, v))
    assert out.shape == (10000, 3)
    ref = np.array([C[k] @ v[k] for k in range(0, 10000, 97)])
    close(out[::97], ref, 1e-12)
    close(np.linalg.norm(out, axis=1), np.linalg.norm(v, axis=1), 1e-12)


def test_orthogonality_errors_values():
    C = np.stack([np.eye(3), 2 * np.eye(3), _Rz(0.3), np.diag([1.0, 1.0, 1.001])])
    close(orthogonality_errors(C), [0, 3, 0, 1.001 ** 2 - 1], 1e-12)


def test_are_rotations_rejects_reflections_and_scaling():
    R = _Rz(0.7)
    F = R @ np.diag([1.0, 1.0, -1.0])
    C = np.stack([R, F, 1.01 * R, -np.eye(3), np.eye(3), R + 1e-7])
    out = np.asarray(are_rotations(C))
    assert out.shape == (6,) and out.dtype == bool, "are_rotations must return a boolean (n,) array"
    close(out.astype(float), [1, 0, 0, 0, 1, 0], 0)
    assert bool(np.asarray(are_rotations(np.stack([R + 1e-7]), tol=1e-6))[0]), "tol must be respected"


def test_solve_batch_without_inverse():
    rng = np.random.default_rng(835)
    A = rng.normal(size=(2000, 3, 3)) + 3 * np.eye(3)
    b = rng.normal(size=(2000, 3))
    saved = np.linalg.inv

    def _no_inv(*a, **k):
        raise AssertionError("solve_batch must not form an inverse (np.linalg.inv was called)")

    np.linalg.inv = _no_inv
    try:
        x = np.asarray(solve_batch(A, b))
    finally:
        np.linalg.inv = saved
    assert x.shape == (2000, 3), f"expected (2000, 3), got {x.shape}"
    close(np.einsum("nij,nj->ni", A, x), b, 1e-9)
    close(x[7], np.linalg.solve(A[7], b[7]), 1e-12)


def test_no_python_loops():
    for fn in (apply_batch, orthogonality_errors, are_rotations, solve_batch):
        ops = _loop_ops(fn)
        assert not ops, f"{fn.__name__} must be vectorised (found {sorted(set(ops))})"
