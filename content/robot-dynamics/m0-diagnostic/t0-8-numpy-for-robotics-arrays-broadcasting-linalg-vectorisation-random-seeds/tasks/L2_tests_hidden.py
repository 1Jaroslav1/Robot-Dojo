import numpy as np
import dis, types


def _loop_ops(fn):
    found, stack = [], [fn.__code__]
    while stack:
        c = stack.pop()
        found += [i.opname for i in dis.get_instructions(c) if i.opname in ("FOR_ITER", "JUMP_BACKWARD", "JUMP_BACKWARD_NO_INTERRUPT")]
        stack += [k for k in c.co_consts if isinstance(k, types.CodeType)]
    return found


def test_three_points():
    P = np.array([[0.0, 0, 0], [3, 4, 0], [0, 0, 1]])
    close(pairwise_distances(P), [[0, 5, 1], [5, 0, np.sqrt(26)], [1, np.sqrt(26), 0]], 1e-12)


def test_thousand_points_3d():
    rng = np.random.default_rng(821)
    P = rng.uniform(-2, 2, size=(1000, 3))
    D = np.asarray(pairwise_distances(P))
    assert D.shape == (1000, 1000), f"expected (1000, 1000), got {D.shape}"
    i = rng.integers(0, 1000, 200)
    j = rng.integers(0, 1000, 200)
    close(D[i, j], np.linalg.norm(P[i] - P[j], axis=1), 1e-12)
    assert np.all(np.diag(D) == 0.0), "the diagonal must be exactly 0 (use differences, not the |p|^2 trick)"
    assert np.array_equal(D, D.T), "the matrix must be exactly symmetric"


def test_against_loop_version():
    rng = np.random.default_rng(822)
    P = rng.normal(size=(50, 3))
    L = np.asarray(pairwise_loop(P))
    close(L, np.linalg.norm(P[:, None] - P[None], axis=-1), 1e-12)
    close(pairwise_distances(P), L, 1e-12)


def test_two_clouds_2d():
    rng = np.random.default_rng(823)
    P = rng.normal(size=(7, 2))
    Q = rng.normal(size=(4, 2))
    D = np.asarray(pairwise_distances(P, Q))
    assert D.shape == (7, 4)
    close(D, np.linalg.norm(P[:, None] - Q[None], axis=-1), 1e-12)


def test_single_point_and_duplicates():
    close(pairwise_distances(np.array([[1.0, 2.0, 3.0]])), [[0.0]], 0)
    P = np.array([[0.0, 0, 0], [5, 5, 5], [0, 0, 0], [5, 5, 6]])
    D = pairwise_distances(P)
    assert D[0, 2] == 0.0
    close(nearest_neighbour(P), [2, 3, 0, 1], 0)


def test_nearest_neighbour_random():
    rng = np.random.default_rng(824)
    P = rng.normal(size=(300, 3))
    nn = np.asarray(nearest_neighbour(P))
    assert nn.shape == (300,)
    D = np.linalg.norm(P[:, None] - P[None], axis=-1)
    np.fill_diagonal(D, np.inf)
    close(nn, np.argmin(D, axis=1), 0)
    assert np.all(nn != np.arange(300)), "a point is not its own neighbour"


def test_no_python_loops():
    for fn in (pairwise_distances, nearest_neighbour):
        ops = _loop_ops(fn)
        assert not ops, f"{fn.__name__} must be vectorised (found {sorted(set(ops))})"
