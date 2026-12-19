import numpy as np
import dis, types


def _loop_ops(fn):
    found, stack = [], [fn.__code__]
    while stack:
        c = stack.pop()
        found += [i.opname for i in dis.get_instructions(c) if i.opname in ("FOR_ITER", "JUMP_BACKWARD", "JUMP_BACKWARD_NO_INTERRUPT")]
        stack += [k for k in c.co_consts if isinstance(k, types.CodeType)]
    return found


def _ref(q, L):
    t1, t2, t3 = q[0], q[0] + q[1], q[0] + q[1] + q[2]
    pts = [np.zeros(2)]
    for li, t in zip(L, (t1, t2, t3)):
        pts.append(pts[-1] + li * np.array([np.cos(t), np.sin(t)]))
    th = [t1, t2, t3]
    J = np.zeros((3, 3))
    for j in range(3):
        J[0, j] = -sum(L[i] * np.sin(th[i]) for i in range(j, 3))
        J[1, j] = sum(L[i] * np.cos(th[i]) for i in range(j, 3))
        J[2, j] = 1.0
    return np.array([pts[3][0], pts[3][1], t3]), np.array(pts), J


def test_against_loop_reference():
    rng = np.random.default_rng(841)
    L = np.array([0.7, 0.5, 0.3])
    Q = rng.uniform(-np.pi, np.pi, size=(200, 3))
    F = np.asarray(fk_3r_batch(Q, L))
    P = np.asarray(joint_positions_batch(Q, L))
    J = np.asarray(jacobian_3r_batch(Q, L))
    assert F.shape == (200, 3) and P.shape == (200, 4, 2) and J.shape == (200, 3, 3), "wrong output shapes"
    for k in range(0, 200, 7):
        f, p, j = _ref(Q[k], L)
        close(F[k], f, 1e-12)
        close(P[k], p, 1e-12)
        close(J[k], j, 1e-12)


def test_shapes_small_and_large():
    L = np.array([1.0, 1.0, 1.0])
    assert np.asarray(fk_3r_batch(np.zeros((1, 3)), L)).shape == (1, 3)
    assert np.asarray(joint_positions_batch(np.zeros((1, 3)), L)).shape == (1, 4, 2)
    Q = np.random.default_rng(842).uniform(-3, 3, size=(100000, 3))
    F = np.asarray(fk_3r_batch(Q, L))
    assert F.shape == (100000, 3)
    close(F[-1], _ref(Q[-1], L)[0], 1e-12)
    assert np.asarray(jacobian_3r_batch(Q, L)).shape == (100000, 3, 3)


def test_analytic_vs_finite_differences():
    rng = np.random.default_rng(843)
    L = np.array([0.9, 0.6, 0.4])
    Q = rng.uniform(-np.pi, np.pi, size=(500, 3))
    Jfd = np.asarray(fd_jacobian_batch(Q, L))
    assert Jfd.shape == (500, 3, 3)
    close(jacobian_3r_batch(Q, L), Jfd, 1e-6)


def test_fd_uses_six_batch_calls():
    g = globals()
    original = g["fk_3r_batch"]
    calls = []

    def counting(Q, L):
        calls.append(np.asarray(Q).shape)
        return original(Q, L)

    g["fk_3r_batch"] = counting
    try:
        fd_jacobian_batch(np.random.default_rng(844).normal(size=(50, 3)), np.array([1.0, 1.0, 1.0]))
    finally:
        g["fk_3r_batch"] = original
    assert len(calls) == 6, f"expected 6 batched calls of fk_3r_batch, got {len(calls)}"
    assert all(s == (50, 3) for s in calls), "each call must evaluate the whole batch"


def test_stretched_configuration_is_singular():
    L = np.array([1.0, 0.8, 0.5])
    Q = np.array([[0.4, 0.0, 0.0], [-1.2, 0.0, 0.0]])
    J = np.asarray(jacobian_3r_batch(Q, L))
    for k in range(2):
        assert np.linalg.matrix_rank(J[k, :2, :], tol=1e-9) == 1, "stretched arm: all position columns are parallel (rank 1)"
        assert np.linalg.matrix_rank(J[k], tol=1e-9) == 2, "stretched arm: the full Jacobian has rank 2"
        close(np.linalg.det(J[k]), 0.0, 1e-12)


def test_no_python_loops():
    for fn in (fk_3r_batch, joint_positions_batch, jacobian_3r_batch):
        ops = _loop_ops(fn)
        assert not ops, f"{fn.__name__} must be vectorised (found {sorted(set(ops))})"
