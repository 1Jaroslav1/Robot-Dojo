import numpy as np


def test_plan_example():
    close(skew([1.0, 2.0, 3.0]), [[0, -3, 2], [3, 0, -1], [-2, 1, 0]], 0)


def test_cross_product_on_random_vectors():
    rng = np.random.default_rng(91)
    for a, b in zip(rng.normal(size=(30, 3)), rng.normal(size=(30, 3))):
        close(np.asarray(skew(a), float) @ b, np.cross(a, b), 1e-12)


def test_skew_symmetry_and_null_vector():
    rng = np.random.default_rng(92)
    w = rng.normal(size=3)
    S = np.asarray(skew(w), float)
    close(S.T, -S, 0)
    close(S @ w, np.zeros(3), 1e-12)


def test_vee_inverts_skew():
    rng = np.random.default_rng(93)
    for w in rng.normal(size=(10, 3)):
        close(vee(skew(w)), w, 0)
    close(vee([[0, -3, 2], [3, 0, -1], [-2, 1, 0]]), [1, 2, 3], 0)
