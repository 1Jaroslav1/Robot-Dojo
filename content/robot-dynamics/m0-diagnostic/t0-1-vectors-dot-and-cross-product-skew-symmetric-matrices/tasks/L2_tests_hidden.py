import numpy as np


def _cross(a, b):
    return np.stack([a[..., 1] * b[..., 2] - a[..., 2] * b[..., 1],
                     a[..., 2] * b[..., 0] - a[..., 0] * b[..., 2],
                     a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]], -1)


def test_skew_reference_and_dtype():
    S = np.asarray(skew(np.array([1, 2, 3])), float)   # integer input must still work
    close(S, [[0, -3, 2], [3, 0, -1], [-2, 1, 0]], 0)
    close(np.asarray(skew([1e-300, 0, -7e200]), float), [[0, 7e200, 0], [-7e200, 0, -1e-300], [0, 1e-300, 0]], 0)


def test_cross_identity_1000_pairs():
    rng = np.random.default_rng(201)
    A = rng.normal(size=(1000, 3)) * rng.uniform(0.1, 10, (1000, 1))
    B = rng.normal(size=(1000, 3))
    worst = 0.0
    for a, b in zip(A, B):
        worst = max(worst, float(np.max(np.abs(np.asarray(skew(a), float) @ b - _cross(a, b)))))
    assert worst < 1e-12, f"max |skew(a) @ b - a x b| = {worst:.3g}"


def test_skew_properties():
    rng = np.random.default_rng(202)
    for a in rng.normal(size=(200, 3)):
        S = np.asarray(skew(a), float)
        close(S.T, -S, 0)                 # [a]x^T = -[a]x
        close(S @ a, np.zeros(3), 1e-14)  # [a]x a = 0
        close(np.diag(S), np.zeros(3), 0)


def test_batched_shapes_and_values():
    rng = np.random.default_rng(203)
    A = rng.normal(size=(500, 3))
    S = np.asarray(skew(A), float)
    assert S.shape == (500, 3, 3), f"skew of (500, 3) must have shape (500, 3, 3), got {S.shape}"
    for i in [0, 17, 499]:
        close(S[i], skew(A[i]), 0)
    back = np.asarray(unskew(S), float)
    assert back.shape == (500, 3), f"unskew of (500, 3, 3) must have shape (500, 3), got {back.shape}"
    close(back, A, 0)


def test_cross_batch():
    rng = np.random.default_rng(204)
    A, B = rng.normal(size=(1000, 3)), rng.normal(size=(1000, 3))
    C = np.asarray(cross_batch(A, B), float)
    assert C.shape == (1000, 3), f"cross_batch must return (1000, 3), got {C.shape}"
    close(C, _cross(A, B), 1e-12)


def test_unskew_uses_skew_part_only():
    rng = np.random.default_rng(205)
    for _ in range(100):
        a = rng.normal(size=3)
        N = rng.normal(size=(3, 3))
        sym = 1e-3 * (N + N.T)                            # symmetric noise must be ignored
        close(unskew(np.asarray(skew(a), float) + sym), a, 1e-14)
    # a general matrix: the answer is the vee of (M - M^T)/2
    M = np.arange(9.0).reshape(3, 3)
    close(unskew(M), [0.5 * (M[2, 1] - M[1, 2]), 0.5 * (M[0, 2] - M[2, 0]), 0.5 * (M[1, 0] - M[0, 1])], 1e-15)


def test_jacobian_column_example():
    # revolute joint about n at position p: the linear-velocity column of the Jacobian is n x (r_E - p)
    n = np.array([0.0, 0.0, 1.0])
    p = np.array([0.5, 0.0, 0.0])
    r_E = np.array([1.5, 1.0, 0.3])
    close(np.asarray(skew(n), float) @ (r_E - p), [-1.0, 1.0, 0.0], 1e-15)
