import numpy as np


def test_manipulability_general_matrix():
    rng = np.random.default_rng(51)
    for m, n in [(2, 2), (2, 3), (3, 3), (6, 7)]:
        J = rng.normal(size=(m, n))
        assert abs(manipulability(J) - np.prod(np.linalg.svd(J, compute_uv=False))) < 1e-9


def test_grid_values():
    l1, l2, n = 1.0, 0.6, 41
    q1s, q2s, W = manipulability_grid(l1, l2, n)
    close(q1s, np.linspace(-np.pi, np.pi, n), 1e-12)
    close(q2s, np.linspace(-np.pi, np.pi, n), 1e-12)
    ref = np.tile(np.abs(l1 * l2 * np.sin(np.linspace(-np.pi, np.pi, n))), (n, 1))
    close(W, ref, 1e-6)


def test_mask_marks_q2_zero_and_pi_only():
    q1s, q2s, W = manipulability_grid(1.0, 1.0, 41)
    M = np.asarray(singular_mask(W))
    cols = np.where(M.all(axis=0))[0]
    close(sorted(np.abs(q2s[cols])), [0.0, np.pi, np.pi], 1e-9)
    assert M.sum() == 3 * 41, "only the columns q2 = -pi, 0, pi are singular"


try:
    q1s_, q2s_, W_ = manipulability_grid(1.0, 1.0, 61)
    __viz__ = {"q2": [float(v) for v in q2s_], "w_at_q1_0": [float(v) for v in np.asarray(W_)[30]],
               "singular_q2": [float(q2s_[j]) for j in np.where(np.asarray(singular_mask(W_)).all(axis=0))[0]]}
except Exception:
    __viz__ = {}
