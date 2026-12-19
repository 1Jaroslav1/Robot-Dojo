import numpy as np

A = np.array([[0.0, -1.0], [1.0, 0.0]])
B = np.array([[1.0, 0.0], [0.0, 2.0]])
_names = ["dot", "matmul", "einsum", "tensordot", "inner", "vdot"]


def _with_blocked(fn):
    saved = {n: getattr(np, n) for n in _names}
    saved_md = np.linalg.multi_dot

    def _blocked(*args, **kwargs):
        raise AssertionError("multiply with the row-times-column rule yourself: numpy product routines are blocked here")
    for n in _names:
        setattr(np, n, _blocked)
    np.linalg.multi_dot = _blocked
    try:
        return fn()
    finally:
        for n, f in saved.items():
            setattr(np, n, f)
        np.linalg.multi_dot = saved_md


def test_plan_example_and_commutator():
    close(matmul(A, B), [[0, -2], [1, 0]], 1e-15)
    close(matmul(B, A), [[0, -1], [2, 0]], 1e-15)
    close(commutator(A, B), [[0, -1], [-1, 0]], 1e-15)


def test_random_rectangular_against_numpy():
    rng = np.random.default_rng(501)
    cases = [(rng.normal(size=(m, n)), rng.normal(size=(n, p))) for m, n, p in
             [(1, 1, 1), (1, 5, 1), (5, 1, 4), (3, 4, 2), (6, 6, 6), (2, 7, 3)]]
    refs = [X @ Y for X, Y in cases]
    outs = _with_blocked(lambda: [np.asarray(matmul(X, Y), float) for X, Y in cases])
    for o, r in zip(outs, refs):
        close(o, r, 1e-12)


def test_shape_mismatch_raises():
    for X, Y in [(np.ones((2, 3)), np.ones((2, 3))), (np.ones((3, 1)), np.ones((3, 1)))]:
        try:
            matmul(X, Y)
        except ValueError:
            continue
        raise AssertionError(f"matmul of {X.shape} and {Y.shape} must raise ValueError")


def test_composition_order():
    # the map 'first B, then A' is AB: (AB) p = A (B p)
    rng = np.random.default_rng(502)
    for _ in range(50):
        X, Y = rng.normal(size=(2, 3, 3))
        p = rng.normal(size=(3, 1))
        close(matmul(matmul(X, Y), p), X @ (Y @ p), 1e-12)
        close(matmul(X, Y).T, matmul(Y.T, X.T), 1e-12)     # (XY)^T = Y^T X^T


def test_commutator_properties():
    rng = np.random.default_rng(503)
    for _ in range(30):
        X, Y = rng.normal(size=(2, 3, 3))
        C = np.asarray(commutator(X, Y), float)
        close(C, -np.asarray(commutator(Y, X), float), 1e-12)
        close(np.trace(C), 0.0, 1e-12)                      # trace(XY) = trace(YX)
    # rotations about the same axis commute, about different axes they do not
    def Rz(t):
        return np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1.0]])

    def Rx(t):
        return np.array([[1.0, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]])
    close(commutator(Rz(0.3), Rz(1.2)), np.zeros((3, 3)), 1e-15)
    assert np.max(np.abs(np.asarray(commutator(Rz(np.pi / 2), Rx(np.pi / 2)), float))) > 0.5


def test_square_image_and_area():
    P = np.asarray(square_image(matmul(A, B)), float)
    close(P, [[0, 0], [0, 1], [-2, 1], [-2, 0]], 1e-15)
    Q = np.asarray(square_image(matmul(B, A)), float)
    close(Q, [[0, 0], [0, 2], [-1, 2], [-1, 0]], 1e-15)
    close(signed_area(A), 1.0, 1e-15)
    close(signed_area(B), 2.0, 1e-15)
    close(signed_area([[0.0, 1.0], [1.0, 0.0]]), -1.0, 1e-15)   # a reflection flips orientation
    rng = np.random.default_rng(504)
    for M in rng.normal(size=(50, 2, 2)):
        close(signed_area(M), M[0, 0] * M[1, 1] - M[0, 1] * M[1, 0], 1e-12)   # = det M
